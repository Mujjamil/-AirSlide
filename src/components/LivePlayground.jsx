import React, { useRef, useState } from 'react';
import { Camera, CameraOff, Upload, Maximize, ArrowRight, ArrowLeft } from 'lucide-react';
import SlideCanvas from './SlideCanvas';
import { TrackingStatus } from './CameraWidget';

export default function LivePlayground({
  setCameraMount,
  viewerOpen,
  isCameraRunning,
  onToggleCamera,
  currentGesture,
  latchedGesture,
  handDetected,
  currentPage,
  totalPages,
  onPageChange,
  onLaunchPresentation,
  pdfRenderer,
  hasPdf,
  onFileUpload,
  pdfFileName,
}) {
  const fileInputRef = useRef(null);
  const [isDragOver, setIsDragOver] = useState(false);


  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onFileUpload(e.dataTransfer.files[0]);
    }
  };

  return <section id="demo" className="block-pad" onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}>
    <div className="tools">
      <h2>Playground</h2>
      <div className="actions">
        <input type="file" ref={fileInputRef} hidden accept=".pdf,.pptx" onChange={e=>{
          const file = e.target.files[0];
          if(file) onFileUpload(file);
          e.target.value='';
        }}/>
        <button className="pill glass" onClick={()=>fileInputRef.current.click()}><Upload/>Upload slides</button>
        <button className="pill solid" onClick={onLaunchPresentation}><Maximize/>Present</button>
      </div>
    </div>
    <div className="studio">
      <div>
        <div className="monitor">
          <div className="absolute inset-0" ref={setCameraMount}/>
          {isCameraRunning && <TrackingStatus {...{ handDetected, currentGesture, latchedGesture }} />}
          {!isCameraRunning && <div className="standby"><CameraOff/>Camera off</div>}
        </div>
        <div className="row">
          <button className="pill glass" onClick={onToggleCamera}><Camera/>{isCameraRunning?'Stop camera':'Start camera'}</button>
          <a href="#gestures">Gesture guide ↗</a>
        </div>
      </div>
      <div>
        <div className="preview" style={{outline:isDragOver?'2px solid #abd7ff':''}}>
          {!viewerOpen && <SlideCanvas {...{pdfRenderer,hasPdf,currentPage,totalPages}}/>}
        </div>
        <div className="row">
          <span className="truncate">{pdfFileName || 'Sample deck · Drop a PDF or PPTX here'}</span>
          <div className="pager">
            <button disabled={currentPage===1} aria-label="Previous slide" onClick={()=>onPageChange(currentPage-1)}><ArrowLeft/></button>
            {currentPage} / {totalPages}
            <button disabled={currentPage===totalPages} aria-label="Next slide" onClick={()=>onPageChange(currentPage+1)}><ArrowRight/></button>
          </div>
        </div>
      </div>
    </div>
  </section>;
}
