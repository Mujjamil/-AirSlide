import React, { useEffect, useRef } from 'react';
import {Brand} from './Header';
import { DEFAULT_EDITORIAL_SLIDES } from '../constants/gestures';

export default function SlideCanvas({
  pdfRenderer,
  hasPdf,
  currentPage = 1,
  totalPages = 5,
  className = '',
  aspectRatio = '16/9',
}) {
  const canvasRef = useRef(null);
  const editorialSlide = DEFAULT_EDITORIAL_SLIDES[currentPage - 1] || DEFAULT_EDITORIAL_SLIDES[0];

  // If a PDF is loaded, render to canvas
  useEffect(() => {
    if (!hasPdf || !pdfRenderer || !canvasRef.current) return;

    let isMounted = true;
    pdfRenderer.setCanvas(canvasRef.current);

    // The stage also resizes when the camera panel opens or folds.
    const resize = new ResizeObserver(() => {
      if (!isMounted) return;
      pdfRenderer.renderPageFullScreen(currentPage).catch((err) => {
        if (isMounted && err.name !== 'RenderingCancelledException') {
          console.warn('PDF render error:', err);
        }
      });
    });
    resize.observe(canvasRef.current.parentElement);
    return () => {
      isMounted = false;
      resize.disconnect();
    };
  }, [hasPdf, pdfRenderer, currentPage]);

  if (hasPdf) {
    return (
      <div className={`relative flex items-center justify-center w-full h-full ${className}`}>
        <canvas
          ref={canvasRef}
          className="block max-w-full max-h-full object-contain"
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      </div>
    );
  }

  return <div className={'sample sample-'+currentPage+' '+className} style={{aspectRatio}}>
    <div><Brand/><span>0{currentPage} / 0{totalPages}</span></div>
    <h3>{editorialSlide.title}</h3>
    <p>{editorialSlide.subtitle}</p>
  </div>;
}
