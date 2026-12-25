import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import ReactDOM from 'react-dom';
import Header from './components/Header';
import Hero from './components/Hero';
import GestureShowcase from './components/GestureShowcase';
import HowItWorks from './components/HowItWorks';
import LivePlayground from './components/LivePlayground';
import TechSpecs from './components/TechSpecs';
import Footer from './components/Footer';
import Viewer from './components/Viewer';
import CameraFeed from './components/CameraFeed';
import Toast from './components/Toast';
import LoadingOverlay from './components/LoadingOverlay';
import { PDFRenderer } from './services/pdfRenderer';
import { convertPptxToPdf } from './services/pptxConverter';
import { GestureEngine } from './services/gestureEngine';
import { GESTURE_META, DEFAULT_EDITORIAL_SLIDES } from './constants/gestures';

export default function App() {
  const [file, setFile] = useState(null);
  const [totalPages, setTotalPages] = useState(DEFAULT_EDITORIAL_SLIDES.length);
  const [currentPage, setCurrentPage] = useState(1);
  const [presentationOpen, setPresentationOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('Loading…');
  const [toast, setToast] = useState(null);

  // Gesture & Camera states
  const [currentGesture, setCurrentGesture] = useState('none');
  const [latchedGesture, setLatchedGesture] = useState('none');
  const [handDetected, setHandDetected] = useState(false);
  const [flashTrigger, setFlashTrigger] = useState(null);
  const [camVisible, setCamVisible] = useState(true);
  const [isCameraRunning, setIsCameraRunning] = useState(false);
  const [playgroundMount, setPlaygroundMount] = useState(null);
  const [viewerMount, setViewerMount] = useState(null);

  // Active portal mount target: Viewer widget during presentation, LivePlayground otherwise
  const activeCameraMount = presentationOpen ? (viewerMount || playgroundMount) : playgroundMount;

  // Move the same video and canvas so the running engine keeps its DOM references.
  const [cameraHost] = useState(() => document.createElement('div'));
  useLayoutEffect(() => {
    if (!activeCameraMount) return;
    cameraHost.className = 'absolute inset-0';
    activeCameraMount.appendChild(cameraHost);
    return () => cameraHost.remove();
  }, [activeCameraMount]);

  // Service instances & element refs
  const pdfRendererRef = useRef(null);
  const gestureEngineRef = useRef(null);
  const videoRef = useRef(null);
  const gestureCanvasRef = useRef(null);
  const toastTimerRef = useRef(null);
  const totalPagesRef = useRef(DEFAULT_EDITORIAL_SLIDES.length);

  // Sync ref with totalPages
  useEffect(() => {
    totalPagesRef.current = totalPages;
  }, [totalPages]);

  const showToast = useCallback((message, type = 'info') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);



  // Handle gesture trigger from engine
  const handleGestureTrigger = useCallback(
    (gesture) => {
      setFlashTrigger({ id: Date.now(), gesture });

      setCurrentPage((prev) => {
        const total = totalPagesRef.current;
        switch (gesture) {
          case 'next':
            return Math.min(total, prev + 1);
          case 'prev':
            return Math.max(1, prev - 1);
          case 'first':
            return 1;
          case 'last':
            return total;
          default:
            return prev;
        }
      });
    },
    []
  );

  // Helper to ensure MediaPipe CDN libraries are ready
  const ensureMediaPipeReady = async () => {
    if (window.Hands && window.Camera) return true;
    for (let i = 0; i < 20; i++) {
      await new Promise((resolve) => setTimeout(resolve, 150));
      if (window.Hands && window.Camera) return true;
    }
    return false;
  };

  // Start Camera and Gesture Engine
  const startCamera = async () => {
    try {
      setIsLoading(true);
      setLoadingText('Starting camera…');

      const isReady = await ensureMediaPipeReady();
      if (!isReady) {
        throw new Error('MediaPipe gesture vision models are still loading. Please try again.');
      }

      // Ensure video element is available from ref or DOM portal
      let vidEl = videoRef.current || document.querySelector('video');
      let canEl = gestureCanvasRef.current || document.querySelector('canvas[aria-hidden="true"]');

      if (!vidEl) {
        await new Promise((r) => setTimeout(r, 150));
        vidEl = videoRef.current || document.querySelector('video');
        canEl = gestureCanvasRef.current || document.querySelector('canvas[aria-hidden="true"]');
      }

      if (!vidEl) {
        throw new Error('Webcam display viewport is not mounted yet. Please retry.');
      }

      if (!gestureEngineRef.current) {
        const engine = new GestureEngine({
          videoElement: vidEl,
          canvasElement: canEl,
          onHandDetected: (detected) => setHandDetected(detected),
          onLatchChange: setLatchedGesture,
          onGestureChange: (g) => setCurrentGesture(g),
          onGesture: (g) => handleGestureTrigger(g),
        });
        gestureEngineRef.current = engine;
      } else {
        gestureEngineRef.current.setElements(vidEl, canEl);
      }

      await gestureEngineRef.current.start();
      setIsCameraRunning(true);
      setIsLoading(false);
    } catch (err) {
      console.warn('Camera initiation failed:', err);
      setIsLoading(false);
      showToast(err.message || 'Camera access required for gesture control', 'error');
    }
  };

  const stopCamera = () => {
    if (gestureEngineRef.current) {
      gestureEngineRef.current.stop();
    }
    setIsCameraRunning(false);
    setHandDetected(false);
    setCurrentGesture('none');
    setLatchedGesture('none');
    showToast('Camera off', 'info');
  };

  const toggleCamera = () => {
    if (isCameraRunning) {
      stopCamera();
    } else {
      startCamera();
    }
  };

  // Handle Presentation Upload (PDF & PPTX)
  const handleFileSelect = async (selectedFile) => {
    if (!selectedFile) return;

    const isPdf = selectedFile.type === 'application/pdf' || selectedFile.name.toLowerCase().endsWith('.pdf');
    const isPptx = selectedFile.name.toLowerCase().endsWith('.pptx') || selectedFile.type.includes('presentationml');

    if (!isPdf && !isPptx) {
      showToast('Please select a valid PDF or PPTX presentation document', 'error');
      return;
    }

    setIsLoading(true);

    try {
      let fileToRender = selectedFile;
      if (isPptx) {
        setLoadingText('Connecting to PPTX conversion server…');
        fileToRender = await convertPptxToPdf(selectedFile, (msg) => setLoadingText(msg));
      } else {
        setLoadingText('Opening PDF…');
      }

      if (pdfRendererRef.current) {
        pdfRendererRef.current.unload();
      }

      const renderer = new PDFRenderer(null);
      const pages = await renderer.load(fileToRender);
      pdfRendererRef.current = renderer;

      setFile(selectedFile);
      setTotalPages(pages);
      totalPagesRef.current = pages;
      setCurrentPage(1);

      setIsLoading(false);
      showToast(`Loaded "${selectedFile.name}" (${pages} slides)`, 'success');
    } catch (err) {
      console.error(err);
      setIsLoading(false);
      showToast(err.message || 'Failed to parse presentation document', 'error');
    }
  };

  // Simulate gesture action directly from GestureShowcase
  const handleSimulateGesture = (gestureId) => {
    handleGestureTrigger(gestureId);
    showToast(`Simulated gesture: ${GESTURE_META[gestureId]?.editorialName || gestureId}`, 'info');
  };

  // Presentation Mode toggles
  const handleLaunchPresentation = () => {
    setFlashTrigger(null);
    setCamVisible(true); // ensure camera widget is visible
    setPresentationOpen(true);
    // Camera auto-starts via useEffect below (with 200ms delay for DOM to settle)
  };


  const handleClosePresentation = () => {
    setPresentationOpen(false);
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  };

  // Auto-start camera when presentation opens — delayed so Viewer+CameraFeed render first
  useEffect(() => {
    if (!presentationOpen) return;
    if (isCameraRunning) return;
    const t = setTimeout(() => {
      startCamera();
    }, 200); // wait one render cycle for videoRef to be set
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presentationOpen]);

  const scrollToDemo = () => {
    const demoEl = document.getElementById('demo');
    if (demoEl) {
      demoEl.scrollIntoView({ behavior: 'smooth' });
    }
  };


  return (
    <div id="top">

      {/* Navigation Header */}
      <Header
        onLaunchPresentation={handleLaunchPresentation}
        isPresentationOpen={presentationOpen}
      />

      {/* Main Editorial Landing Experience */}
      <main className="relative">
        <Hero
          onLaunchPresentation={handleLaunchPresentation}
          onScrollToDemo={scrollToDemo}
        />


        <GestureShowcase onSimulateGesture={handleSimulateGesture} />

        <HowItWorks />

        <LivePlayground
          setCameraMount={setPlaygroundMount}
          viewerOpen={presentationOpen}


          isCameraRunning={isCameraRunning}
          onToggleCamera={toggleCamera}
          currentGesture={currentGesture}
          latchedGesture={latchedGesture}
          handDetected={handDetected}
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          onLaunchPresentation={handleLaunchPresentation}
          pdfRenderer={pdfRendererRef.current}
          hasPdf={!!file}
          onFileUpload={handleFileSelect}
          pdfFileName={file?.name}
        />

        <TechSpecs />

        <Footer onLaunchPresentation={handleLaunchPresentation} />
      </main>

      {/* Fullscreen Presentation Mode Modal */}
      {presentationOpen && (
        <Viewer
          setCameraMount={setViewerMount}
          totalPages={totalPages}
          currentPage={currentPage}
          onPageChange={setCurrentPage}
          onClose={handleClosePresentation}
          pdfRenderer={pdfRendererRef.current}
          hasPdf={!!file}
          pdfFileName={file?.name}
          currentGesture={currentGesture}
          latchedGesture={latchedGesture}
          handDetected={handDetected}
          flashTrigger={flashTrigger}
          camVisible={camVisible}
          onToggleCam={() => setCamVisible((v) => !v)}
          isCameraRunning={isCameraRunning}
          onToggleCamera={toggleCamera}
        />
      )}

      {/* Persistent Portal for Camera Feed (Zero Reconnects) */}
      {activeCameraMount &&
        ReactDOM.createPortal(
          <CameraFeed videoRef={videoRef} canvasRef={gestureCanvasRef} />,
          cameraHost
        )}

      {/* Global Utilities */}
      <LoadingOverlay isVisible={isLoading} message={loadingText} />
      <Toast toast={toast} />
    </div>
  );
}
