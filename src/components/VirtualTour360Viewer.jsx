import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { 
    FiRotateCw, FiZoomIn, FiZoomOut, FiMaximize2, FiMinimize2, 
    FiCompass, FiArrowLeft, FiArrowRight, FiArrowUp, FiArrowDown,
    FiRefreshCw
} from 'react-icons/fi';
import { FaCube } from 'react-icons/fa';

// Helpers to detect Google Maps URLs and extract 360 Street View panoid
const isGoogleMaps = (url) => {
    if (!url) return false;
    return /maps\.app\.goo\.gl|goo\.gl\/maps|google\.[a-z.]+\/maps/i.test(url);
};

const extractGoogleStreetViewPanoid = (url) => {
    if (!url) return null;
    const match = url.match(/panoid(?:%3D|=)([a-zA-Z0-9_-]+)/i) || url.match(/!1s([a-zA-Z0-9_-]{15,})!2e/);
    return match ? match[1] : null;
};

// URL formatter to convert other third-party embeds (Matterport, Kuula, YouTube)
const getCleanEmbedUrl = (rawUrl) => {
    if (!rawUrl) return '';
    let url = rawUrl.trim();

    // If user pasted an HTML embed code: <iframe src="..." ...>
    if (url.includes('<iframe')) {
        const match = url.match(/src=["'](.*?)["']/i);
        if (match && match[1]) {
            url = match[1];
        }
    }

    // YouTube convert watch/short link to embed
    if (url.includes('youtube.com/watch?v=')) {
        const videoId = url.split('v=')[1]?.split('&')[0];
        if (videoId) return `https://www.youtube.com/embed/${videoId}?autoplay=0&rel=0`;
    }
    if (url.includes('youtu.be/')) {
        const videoId = url.split('youtu.be/')[1]?.split('?')[0];
        if (videoId) return `https://www.youtube.com/embed/${videoId}?autoplay=0&rel=0`;
    }

    return url;
};

const resolveImageUrl = (img) => {
    if (!img) return null;
    if (img.startsWith('http://') || img.startsWith('https://') || img.startsWith('blob:') || img.startsWith('data:')) {
        return img;
    }
    const clean = img.replace(/^\//, '');
    const host = window.location.hostname || 'localhost';
    return `http://${host}:5000/${clean}`;
};

const VirtualTour360Viewer = ({ virtualTour, venueName = "Venue" }) => {
    const containerRef = useRef(null);
    const canvasContainerRef = useRef(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [isAutoRotate, setIsAutoRotate] = useState(true);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [fov, setFov] = useState(75);
    const [streetViewImageUrl, setStreetViewImageUrl] = useState(null);

    // Three.js internal refs
    const stateRef = useRef({
        scene: null,
        camera: null,
        renderer: null,
        sphereMesh: null,
        isUserInteracting: false,
        onPointerDownPointerX: 0,
        onPointerDownPointerY: 0,
        lon: 180, // Start looking at the center of the scene, away from the wrap seam
        onPointerDownLon: 180,
        lat: 0,
        onPointerDownLat: 0,
        phi: 0,
        theta: 0,
        animationFrameId: null
    });

    const rawEmbed = virtualTour?.embedUrl?.trim() || '';
    const isGMapLink = isGoogleMaps(rawEmbed);

    // Automatically resolve Google Maps Street View 360 Photosphere Image
    useEffect(() => {
        if (!rawEmbed || !isGMapLink) {
            setStreetViewImageUrl(null);
            return;
        }

        // 1. Direct regex extract if panoid is in URL
        const directPanoid = extractGoogleStreetViewPanoid(rawEmbed);
        if (directPanoid) {
            setStreetViewImageUrl(
                `https://streetviewpixels-pa.clients6.google.com/v1/thumbnail?cb_client=maps_sv.tactile&w=2048&h=1024&panoid=${directPanoid}&yaw=0&pitch=0`
            );
            return;
        }

        // 2. If shortlink (maps.app.goo.gl), resolve via backend endpoint
        let isMounted = true;
        const resolveStreetView = async () => {
            try {
                setLoading(true);
                const host = window.location.hostname || 'localhost';
                const res = await fetch(`http://${host}:5000/api/mahals/resolve-streetview?url=${encodeURIComponent(rawEmbed)}`);
                const data = await res.json();
                if (isMounted && data?.success && data?.imageUrl) {
                    setStreetViewImageUrl(data.imageUrl);
                }
            } catch (err) {
                console.error("Failed to resolve Street View 360 Photosphere:", err);
            }
        };

        resolveStreetView();

        return () => {
            isMounted = false;
        };
    }, [rawEmbed, isGMapLink]);

    // Active 360 photo texture: uploaded panorama OR resolved Google Street View 360 Photosphere
    const rawPanorama = virtualTour?.panoramaImage || streetViewImageUrl;
    const panoramaUrl = rawPanorama ? resolveImageUrl(rawPanorama) : null;

    // Only render iframe for non-Google third-party embeds (Matterport, Kuula, YouTube 360)
    const isIframeEmbed = Boolean(rawEmbed) && !isGMapLink && virtualTour?.tourType === 'embed';
    const embedUrl = isIframeEmbed ? getCleanEmbedUrl(rawEmbed) : '';

    // Initialize Three.js Equirectangular Panorama
    useEffect(() => {
        if (isIframeEmbed || !panoramaUrl || !canvasContainerRef.current) {
            if (isIframeEmbed) setLoading(false);
            return;
        }

        setLoading(true);
        setLoadError(false);

        const container = canvasContainerRef.current;
        const width = container.clientWidth || 800;
        const height = container.clientHeight || 520;

        // 1. Scene
        const scene = new THREE.Scene();

        // 2. Camera (inside the sphere)
        const camera = new THREE.PerspectiveCamera(75, width / height, 1, 1100);
        camera.target = new THREE.Vector3(0, 0, 0);

        // 3. Renderer
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(window.devicePixelRatio || 1);
        renderer.setSize(width, height);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;

        // Clean any old canvas
        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        // 4. Geometry: Inverted Sphere for panoramic interior view
        const geometry = new THREE.SphereGeometry(500, 60, 40);
        geometry.scale(-1, 1, 1); // Invert so inside faces viewer

        // 5. Texture Loader
        const loader = new THREE.TextureLoader();
        loader.setCrossOrigin('anonymous');
        loader.load(
            panoramaUrl,
            (texture) => {
                texture.colorSpace = THREE.SRGBColorSpace;
                const material = new THREE.MeshBasicMaterial({ map: texture });
                const mesh = new THREE.Mesh(geometry, material);
                scene.add(mesh);
                stateRef.current.sphereMesh = mesh;
                setLoading(false);
            },
            undefined,
            (err) => {
                console.error("360 Panorama Texture Load Error:", err);
                setLoadError(true);
                setLoading(false);
            }
        );

        stateRef.current.scene = scene;
        stateRef.current.camera = camera;
        stateRef.current.renderer = renderer;

        // 6. Animation loop
        const animate = () => {
            stateRef.current.animationFrameId = requestAnimationFrame(animate);

            if (stateRef.current.isUserInteracting === false && isAutoRotate) {
                stateRef.current.lon += 0.08; // Smooth ambient rotation
            }

            const state = stateRef.current;
            state.lat = Math.max(-85, Math.min(85, state.lat));
            state.phi = THREE.MathUtils.degToRad(90 - state.lat);
            state.theta = THREE.MathUtils.degToRad(state.lon);

            camera.target.x = 500 * Math.sin(state.phi) * Math.cos(state.theta);
            camera.target.y = 500 * Math.cos(state.phi);
            camera.target.z = 500 * Math.sin(state.phi) * Math.sin(state.theta);

            camera.lookAt(camera.target);
            renderer.render(scene, camera);
        };

        animate();

        // 7. Resize handler
        const handleResize = () => {
            if (!container || !renderer || !camera) return;
            const newWidth = container.clientWidth;
            const newHeight = container.clientHeight;
            camera.aspect = newWidth / newHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(newWidth, newHeight);
        };

        window.addEventListener('resize', handleResize);

        return () => {
            window.removeEventListener('resize', handleResize);
            if (stateRef.current.animationFrameId) {
                cancelAnimationFrame(stateRef.current.animationFrameId);
            }
            if (renderer && renderer.domElement) {
                renderer.dispose();
            }
            geometry.dispose();
        };
    }, [isIframeEmbed, panoramaUrl, isAutoRotate]);

    // Pointer Interaction Handlers
    const handlePointerDown = (e) => {
        stateRef.current.isUserInteracting = true;
        const clientX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
        const clientY = e.clientY || (e.touches && e.touches[0].clientY) || 0;
        stateRef.current.onPointerDownPointerX = clientX;
        stateRef.current.onPointerDownPointerY = clientY;
        stateRef.current.onPointerDownLon = stateRef.current.lon;
        stateRef.current.onPointerDownLat = stateRef.current.lat;
    };

    const handlePointerMove = (e) => {
        if (!stateRef.current.isUserInteracting) return;
        const clientX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
        const clientY = e.clientY || (e.touches && e.touches[0].clientY) || 0;
        stateRef.current.lon = (stateRef.current.onPointerDownPointerX - clientX) * 0.15 + stateRef.current.onPointerDownLon;
        stateRef.current.lat = (clientY - stateRef.current.onPointerDownPointerY) * 0.15 + stateRef.current.onPointerDownLat;
    };

    const handlePointerUp = () => {
        stateRef.current.isUserInteracting = false;
    };

    // Wheel Zoom handler
    const handleWheel = (e) => {
        if (!stateRef.current.camera) return;
        e.preventDefault();
        const newFov = Math.max(35, Math.min(95, stateRef.current.camera.fov + e.deltaY * 0.05));
        stateRef.current.camera.fov = newFov;
        stateRef.current.camera.updateProjectionMatrix();
        setFov(Math.round(newFov));
    };

    // Camera Navigation Buttons
    const nudgeCamera = (dLon, dLat) => {
        stateRef.current.lon += dLon;
        stateRef.current.lat = Math.max(-85, Math.min(85, stateRef.current.lat + dLat));
    };

    const zoomStep = (delta) => {
        if (!stateRef.current.camera) return;
        const newFov = Math.max(35, Math.min(95, stateRef.current.camera.fov + delta));
        stateRef.current.camera.fov = newFov;
        stateRef.current.camera.updateProjectionMatrix();
        setFov(Math.round(newFov));
    };

    const resetOrientation = () => {
        stateRef.current.lon = 180;
        stateRef.current.lat = 0;
        if (stateRef.current.camera) {
            stateRef.current.camera.fov = 75;
            stateRef.current.camera.updateProjectionMatrix();
            setFov(75);
        }
    };

    const toggleFullscreen = () => {
        const el = containerRef.current;
        if (!el) return;

        if (!document.fullscreenElement) {
            el.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
        } else {
            document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
        }
    };

    return (
        <div 
            ref={containerRef}
            className="virtual-tour-360-container position-relative overflow-hidden rounded-4 border shadow-sm"
            style={{ 
                background: '#090d16',
                height: isFullscreen ? '100vh' : '520px',
                borderColor: '#1e293b',
                userSelect: 'none'
            }}
        >
            {/* Top Brand & Guidance Pill */}
            <div className="position-absolute top-0 start-0 m-3 z-3 d-flex align-items-center gap-2 flex-wrap">
                <span 
                    className="badge rounded-pill px-3 py-1.5 fw-bold text-white d-flex align-items-center gap-1.5 shadow-sm"
                    style={{ background: 'rgba(15, 23, 42, 0.85)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.15)', fontSize: '0.72rem' }}
                >
                    <FaCube className="text-warning" size={12} />
                    <span>360° Interactive Walkthrough</span>
                </span>
                {!isIframeEmbed && (
                    <span 
                        className="d-none d-sm-inline-flex badge rounded-pill px-2.5 py-1 text-white-50 small"
                        style={{ background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(8px)', fontSize: '0.68rem' }}
                    >
                        🖱️ Click & Drag to explore in 360°
                    </span>
                )}
            </div>

            {/* Top Right Fullscreen Toggle Only (Never navigates away) */}
            <div className="position-absolute top-0 end-0 m-3 z-3 d-flex align-items-center gap-2">
                <button
                    type="button"
                    onClick={toggleFullscreen}
                    className="btn btn-sm text-white rounded-circle d-flex align-items-center justify-content-center shadow-sm"
                    style={{ width: '36px', height: '36px', background: 'rgba(15, 23, 42, 0.85)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.15)' }}
                    title={isFullscreen ? "Exit Fullscreen" : "Fullscreen View"}
                >
                    {isFullscreen ? <FiMinimize2 size={16} /> : <FiMaximize2 size={16} />}
                </button>
            </div>

            {/* Mode A: Embedded Iframe (Only for Matterport / Kuula / YouTube 360) */}
            {isIframeEmbed && embedUrl ? (
                <div className="w-100 h-100 position-relative">
                    <iframe
                        src={embedUrl}
                        title={`360 Virtual Tour of ${venueName}`}
                        className="w-100 h-100 border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; xr-spatial-tracking"
                        allowFullScreen
                        loading="lazy"
                    />
                </div>
            ) : (
                /* Mode B: Three.js Interactive 3D 360° Spherical Photosphere Canvas - Stays directly in container */
                <div 
                    ref={canvasContainerRef}
                    className="w-100 h-100 cursor-grab position-relative"
                    onMouseDown={handlePointerDown}
                    onMouseMove={handlePointerMove}
                    onMouseUp={handlePointerUp}
                    onMouseLeave={handlePointerUp}
                    onTouchStart={handlePointerDown}
                    onTouchMove={handlePointerMove}
                    onTouchEnd={handlePointerUp}
                    onWheel={handleWheel}
                    style={{ cursor: stateRef.current.isUserInteracting ? 'grabbing' : 'grab' }}
                />
            )}

            {/* Loading Overlay */}
            {loading && !isIframeEmbed && (
                <div className="position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center text-white" style={{ background: 'rgba(9, 13, 22, 0.85)', zIndex: 10 }}>
                    <div className="spinner-border text-warning mb-2" role="status" style={{ width: '2.5rem', height: '2.5rem' }}></div>
                    <span className="small fw-semibold text-white-50">Loading 360° Spherical Photosphere...</span>
                </div>
            )}

            {/* Error Overlay */}
            {loadError && !isIframeEmbed && (
                <div className="position-absolute top-0 start-0 w-100 h-100 d-flex flex-column align-items-center justify-content-center text-white p-4 text-center" style={{ background: '#090d16', zIndex: 10 }}>
                    <FiCompass size={40} className="text-warning mb-2 opacity-50" />
                    <h6 className="fw-bold mb-1">360° Photosphere Unavailable</h6>
                    <p className="text-white-50 small mb-0" style={{ maxWidth: '400px' }}>
                        Unable to render 360° photosphere from link.
                    </p>
                </div>
            )}

            {/* Bottom Glassmorphic Control Dock (For Panorama Canvas - In-Container Controls) */}
            {!isIframeEmbed && panoramaUrl && !loading && !loadError && (
                <div className="position-absolute bottom-0 start-50 translate-middle-x mb-3 z-3">
                    <div 
                        className="d-flex align-items-center gap-1.5 px-3 py-2 rounded-pill shadow-lg"
                        style={{ 
                            background: 'rgba(15, 23, 42, 0.85)', 
                            backdropFilter: 'blur(16px)', 
                            border: '1px solid rgba(255,255,255,0.15)' 
                        }}
                    >
                        {/* Directional Pad */}
                        <button type="button" onClick={() => nudgeCamera(15, 0)} className="btn btn-sm btn-link text-white p-1" title="Pan Left">
                            <FiArrowLeft size={14} />
                        </button>
                        <button type="button" onClick={() => nudgeCamera(0, 10)} className="btn btn-sm btn-link text-white p-1" title="Look Up">
                            <FiArrowUp size={14} />
                        </button>
                        <button type="button" onClick={() => nudgeCamera(0, -10)} className="btn btn-sm btn-link text-white p-1" title="Look Down">
                            <FiArrowDown size={14} />
                        </button>
                        <button type="button" onClick={() => nudgeCamera(-15, 0)} className="btn btn-sm btn-link text-white p-1" title="Pan Right">
                            <FiArrowRight size={14} />
                        </button>

                        <div className="vr bg-white bg-opacity-25 my-1 mx-1" style={{ height: '16px' }} />

                        {/* Zoom Controls */}
                        <button type="button" onClick={() => zoomStep(-8)} className="btn btn-sm btn-link text-white p-1" title="Zoom In">
                            <FiZoomIn size={14} />
                        </button>
                        <span className="text-white-50 small fw-bold px-1" style={{ fontSize: '0.65rem', minWidth: '32px', textAlign: 'center' }}>
                            {Math.round(100 - (fov - 35) * 1.08)}%
                        </span>
                        <button type="button" onClick={() => zoomStep(8)} className="btn btn-sm btn-link text-white p-1" title="Zoom Out">
                            <FiZoomOut size={14} />
                        </button>

                        <div className="vr bg-white bg-opacity-25 my-1 mx-1" style={{ height: '16px' }} />

                        {/* Auto-Rotate Toggle */}
                        <button 
                            type="button" 
                            onClick={() => setIsAutoRotate(!isAutoRotate)} 
                            className={`btn btn-sm rounded-pill px-2.5 py-0.5 fw-bold d-flex align-items-center gap-1 ${isAutoRotate ? 'btn-warning text-dark' : 'btn-outline-light text-white'}`}
                            style={{ fontSize: '0.68rem' }}
                            title="Toggle Auto-Rotation"
                        >
                            <FiRotateCw size={11} className={isAutoRotate ? "spin-slow" : ""} />
                            <span className="d-none d-sm-inline">{isAutoRotate ? "Auto On" : "Auto Off"}</span>
                        </button>

                        {/* Reset Orientation */}
                        <button type="button" onClick={resetOrientation} className="btn btn-sm btn-link text-white p-1" title="Reset Camera View">
                            <FiRefreshCw size={12} />
                        </button>
                    </div>
                </div>
            )}

            <style>{`
                .spin-slow {
                    animation: spin-slow 12s linear infinite;
                }
                @keyframes spin-slow {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
};

export default VirtualTour360Viewer;

