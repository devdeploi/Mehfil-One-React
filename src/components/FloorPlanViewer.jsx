import React, { useState, useRef } from 'react';
import { 
    FiZoomIn, FiZoomOut, FiMaximize2, FiMinimize2, FiRefreshCw, 
    FiDownload, FiLayers, FiMaximize, FiGrid, FiCheckCircle
} from 'react-icons/fi';
import { FaRulerCombined, FaCompressAlt } from 'react-icons/fa';

const FloorPlanViewer = ({ floorPlan, venueName = "Venue" }) => {
    const [zoom, setZoom] = useState(1);
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const [isFullscreen, setIsFullscreen] = useState(false);
    const containerRef = useRef(null);

    const floorPlanImg = floorPlan?.image;

    // Zoom handlers
    const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.3, 3.5));
    const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.3, 0.7));
    const handleReset = () => {
        setZoom(1);
        setPosition({ x: 0, y: 0 });
    };

    // Drag handlers for panning zoomed floor plan
    const handleMouseDown = (e) => {
        if (zoom <= 1) return;
        setIsDragging(true);
        setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
    };

    const handleMouseMove = (e) => {
        if (!isDragging) return;
        setPosition({
            x: e.clientX - dragStart.x,
            y: e.clientY - dragStart.y
        });
    };

    const handleMouseUp = () => setIsDragging(false);

    // Wheel zoom
    const handleWheel = (e) => {
        e.preventDefault();
        const delta = e.deltaY * -0.0015;
        setZoom(prev => Math.min(Math.max(prev + delta, 0.7), 3.5));
    };

    // Fullscreen toggle
    const toggleFullscreen = () => {
        if (!containerRef.current) return;
        if (!document.fullscreenElement) {
            containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
        } else {
            document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
        }
    };

    // Metric conversions
    const totalSqM = floorPlan?.totalSqFt ? Math.round(floorPlan.totalSqFt * 0.092903) : null;
    const diningSqM = floorPlan?.diningSqFt ? Math.round(floorPlan.diningSqFt * 0.092903) : null;

    return (
        <div 
            ref={containerRef}
            className="floorplan-viewer-wrapper rounded-4 overflow-hidden shadow-lg border"
            style={{ 
                background: '#0f172a',
                color: '#fff',
                position: 'relative'
            }}
        >
            {/* Top Bar Header */}
            <div 
                className="d-flex flex-wrap align-items-center justify-content-between p-3 border-bottom"
                style={{ 
                    borderColor: 'rgba(255,255,255,0.08)', 
                    background: 'rgba(15, 23, 42, 0.85)',
                    backdropFilter: 'blur(12px)'
                }}
            >
                <div className="d-flex align-items-center gap-2 mb-2 mb-md-0">
                    <span 
                        className="badge rounded-pill d-flex align-items-center gap-1.5 px-3 py-1.5 fw-bold"
                        style={{ 
                            background: 'linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%)', 
                            color: '#fff', 
                            fontSize: '0.75rem',
                            letterSpacing: '0.04em'
                        }}
                    >
                        <FaRulerCombined size={11} /> ARCHITECTURAL BLUEPRINT & SPECS
                    </span>
                    <span className="text-white-50 small ms-2 d-none d-sm-inline">
                        Interactive Architectural Layout
                    </span>
                </div>

                {/* Interactive Controls */}
                <div className="d-flex align-items-center gap-1.5">
                    <button 
                        className="btn btn-sm btn-outline-light rounded-pill px-2.5 py-1 text-white border-secondary-subtle"
                        style={{ fontSize: '0.78rem', background: 'rgba(255,255,255,0.08)' }}
                        onClick={handleZoomIn}
                        title="Zoom In"
                    >
                        <FiZoomIn size={14} className="me-1" /> Zoom In
                    </button>
                    <button 
                        className="btn btn-sm btn-outline-light rounded-pill px-2.5 py-1 text-white border-secondary-subtle"
                        style={{ fontSize: '0.78rem', background: 'rgba(255,255,255,0.08)' }}
                        onClick={handleZoomOut}
                        title="Zoom Out"
                    >
                        <FiZoomOut size={14} className="me-1" /> Zoom Out
                    </button>
                    <button 
                        className="btn btn-sm btn-outline-light rounded-pill px-2 py-1 text-white border-secondary-subtle"
                        style={{ fontSize: '0.78rem', background: 'rgba(255,255,255,0.08)' }}
                        onClick={handleReset}
                        title="Reset View"
                    >
                        <FiRefreshCw size={13} />
                    </button>
                    <button 
                        className="btn btn-sm btn-outline-light rounded-pill px-2.5 py-1 text-white border-secondary-subtle"
                        style={{ fontSize: '0.78rem', background: 'rgba(255,255,255,0.08)' }}
                        onClick={toggleFullscreen}
                        title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Blueprint"}
                    >
                        {isFullscreen ? <FiMinimize2 size={14} /> : <FiMaximize2 size={14} />}
                    </button>
                    {floorPlanImg && (
                        <a 
                            href={floorPlanImg}
                            download={`${venueName.replace(/\s+/g, '_')}_Floor_Plan.jpg`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm btn-primary rounded-pill px-3 py-1 fw-bold shadow-sm"
                            style={{ 
                                fontSize: '0.78rem', 
                                background: 'linear-gradient(135deg, #e11d48 0%, #be123c 100%)', 
                                border: 'none' 
                            }}
                            title="Download High-Res Blueprint"
                        >
                            <FiDownload size={13} className="me-1" /> High-Res
                        </a>
                    )}
                </div>
            </div>

            {/* Main Interactive Blueprint Canvas / Image Area */}
            <div 
                className="blueprint-canvas-viewport position-relative overflow-hidden"
                style={{ 
                    height: isFullscreen ? 'calc(100vh - 180px)' : '460px',
                    minHeight: '350px',
                    background: 'radial-gradient(circle at center, #1e293b 0%, #0f172a 100%)',
                    cursor: zoom > 1 ? (isDragging ? 'grabbing' : 'grab') : 'default',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    touchAction: 'none'
                }}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onWheel={handleWheel}
            >
                {/* Subtle blueprint architectural grid overlay */}
                <div 
                    style={{
                        position: 'absolute',
                        inset: 0,
                        backgroundImage: `
                            linear-gradient(to right, rgba(255, 255, 255, 0.04) 1px, transparent 1px),
                            linear-gradient(to bottom, rgba(255, 255, 255, 0.04) 1px, transparent 1px)
                        `,
                        backgroundSize: '32px 32px',
                        pointerEvents: 'none'
                    }}
                />

                {floorPlanImg ? (
                    <div
                        style={{
                            transform: `translate(${position.x}px, ${position.y}px) scale(${zoom})`,
                            transition: isDragging ? 'none' : 'transform 0.15s ease-out',
                            maxWidth: '100%',
                            maxHeight: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}
                    >
                        <img 
                            src={floorPlanImg} 
                            alt={`${venueName} Architectural Floor Plan`}
                            style={{
                                maxWidth: '90%',
                                maxHeight: isFullscreen ? '80vh' : '400px',
                                objectFit: 'contain',
                                filter: 'drop-shadow(0 10px 25px rgba(0,0,0,0.5))',
                                userSelect: 'none',
                                pointerEvents: 'none',
                                borderRadius: '8px'
                            }}
                            draggable={false}
                        />
                    </div>
                ) : (
                    /* Fallback schematic preview when dimensional specs exist without raster drawing */
                    <div className="text-center p-4" style={{ maxWidth: '420px', zIndex: 2 }}>
                        <div 
                            className="d-inline-flex p-3 rounded-circle mb-3"
                            style={{ background: 'rgba(14, 165, 233, 0.15)', color: '#38bdf8' }}
                        >
                            <FaRulerCombined size={36} />
                        </div>
                        <h6 className="fw-bold text-white mb-2">Architectural Blueprint On-File</h6>
                        <p className="text-white-50 small mb-3">
                            Certified venue spatial dimensions provided below. For CAD blueprints and stage rigging schemes, contact venue administration.
                        </p>
                        <span className="badge bg-secondary-subtle text-light px-3 py-1.5 rounded-pill small">
                            Verified Dimensions Available Below
                        </span>
                    </div>
                )}

                {/* Zoom indicator badge */}
                <div 
                    className="position-absolute bottom-0 start-0 m-3 px-2.5 py-1 rounded-pill small text-white-50"
                    style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)', fontSize: '0.72rem' }}
                >
                    Zoom: {Math.round(zoom * 100)}% {zoom > 1 && '• Drag to pan'}
                </div>
            </div>

            {/* Dimensional Specifications Strip */}
            <div 
                className="p-3 border-top"
                style={{ 
                    borderColor: 'rgba(255,255,255,0.08)',
                    background: 'rgba(15, 23, 42, 0.95)'
                }}
            >
                <div className="row g-2 text-center">
                    {/* Total Area */}
                    <div className="col-6 col-md-3">
                        <div 
                            className="p-2.5 rounded-3 h-100"
                            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
                        >
                            <div className="text-white-50 small mb-1" style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                Total Hall Area
                            </div>
                            <div className="fw-bold text-white" style={{ fontSize: '1.05rem' }}>
                                {floorPlan?.totalSqFt ? (
                                    <>
                                        {Number(floorPlan.totalSqFt).toLocaleString()} <span className="small text-white-50 fw-normal">sq.ft</span>
                                    </>
                                ) : (
                                    <span className="text-white-50">On Request</span>
                                )}
                            </div>
                            {totalSqM && (
                                <div className="text-info small" style={{ fontSize: '0.68rem' }}>
                                    ≈ {totalSqM.toLocaleString()} m²
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Stage Dimensions */}
                    <div className="col-6 col-md-3">
                        <div 
                            className="p-2.5 rounded-3 h-100"
                            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
                        >
                            <div className="text-white-50 small mb-1" style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                Stage / Dais
                            </div>
                            <div className="fw-bold text-white" style={{ fontSize: '1.05rem' }}>
                                {floorPlan?.stageDimensions ? floorPlan.stageDimensions : <span className="text-white-50">Standard</span>}
                            </div>
                            <div className="text-emerald-400 small" style={{ fontSize: '0.68rem', color: '#34d399' }}>
                                Elevated Dias
                            </div>
                        </div>
                    </div>

                    {/* Dining Hall Area */}
                    <div className="col-6 col-md-3">
                        <div 
                            className="p-2.5 rounded-3 h-100"
                            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
                        >
                            <div className="text-white-50 small mb-1" style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                Dining Hall Area
                            </div>
                            <div className="fw-bold text-white" style={{ fontSize: '1.05rem' }}>
                                {floorPlan?.diningSqFt ? (
                                    <>
                                        {Number(floorPlan.diningSqFt).toLocaleString()} <span className="small text-white-50 fw-normal">sq.ft</span>
                                    </>
                                ) : (
                                    <span className="text-white-50">Dedicated</span>
                                )}
                            </div>
                            {diningSqM && (
                                <div className="text-amber-400 small" style={{ fontSize: '0.68rem', color: '#fbbf24' }}>
                                    ≈ {diningSqM.toLocaleString()} m²
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Ceiling Clearance Height */}
                    <div className="col-6 col-md-3">
                        <div 
                            className="p-2.5 rounded-3 h-100"
                            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
                        >
                            <div className="text-white-50 small mb-1" style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                Ceiling Clearance
                            </div>
                            <div className="fw-bold text-white" style={{ fontSize: '1.05rem' }}>
                                {floorPlan?.ceilingHeight ? floorPlan.ceilingHeight : <span className="text-white-50">Standard</span>}
                            </div>
                            <div className="text-purple-400 small" style={{ fontSize: '0.68rem', color: '#c084fc' }}>
                                Truss & Rigging Friendly
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default FloorPlanViewer;

