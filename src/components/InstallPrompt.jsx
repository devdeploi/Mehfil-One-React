import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { FiDownload, FiSmartphone, FiTablet, FiMonitor, FiX } from 'react-icons/fi';
import './InstallPrompt.css';

const InstallPrompt = () => {
  const location = useLocation();
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [deviceType, setDeviceType] = useState('mobile');
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // Detect device type based on screen width
    const handleResize = () => {
      const width = window.innerWidth;
      if (width < 768) {
        setDeviceType('mobile');
      } else if (width < 1024) {
        setDeviceType('tablet');
      } else {
        setDeviceType('PC');
      }
    };
    
    handleResize(); // Check immediately
    window.addEventListener('resize', handleResize);

    const checkIsIOS = () => {
      const userAgent = window.navigator.userAgent.toLowerCase();
      return /iphone|ipad|ipod/.test(userAgent) || (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
    };

    const checkIsStandalone = () => {
      return ('standalone' in window.navigator) && window.navigator.standalone;
    };

    const iosDevice = checkIsIOS();
    const standaloneMode = checkIsStandalone();
    setIsIOS(iosDevice);

    const hasBeenShown = sessionStorage.getItem('pwa_prompt_shown');

    if (iosDevice && !standaloneMode && !hasBeenShown) {
      setShowPrompt(true);
      sessionStorage.setItem('pwa_prompt_shown', 'true');
    }

    const handleBeforeInstallPrompt = (e) => {
      if (!hasBeenShown) {
        e.preventDefault();
        setDeferredPrompt(e);
        setShowPrompt(true);
        sessionStorage.setItem('pwa_prompt_shown', 'true');
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        handleDismiss();
      }
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setIsClosing(true);
    sessionStorage.setItem('pwa_prompt_shown', 'true'); // Ensure it's marked as shown when dismissed
    setTimeout(() => {
      setShowPrompt(false);
      setIsClosing(false);
    }, 400); // Wait for the fadeOut animation to finish
  };

  if (location.pathname !== '/' || (!showPrompt && !isClosing)) return null;

  return (
    <div className={`pwa-modal-overlay ${isClosing ? 'closing' : ''}`}>
      <div className={`pwa-modal-container ${isClosing ? 'closing' : ''}`}>
        <button className="pwa-close-btn" onClick={handleDismiss} aria-label="Close">
          <FiX size={22} />
        </button>

        <div className="pwa-animation-wrapper">
          <div className="pwa-phone-mockup">
            {deviceType === 'mobile' && <FiSmartphone size={48} className="phone-icon" />}
            {deviceType === 'tablet' && <FiTablet size={48} className="phone-icon" />}
            {deviceType === 'PC' && <FiMonitor size={48} className="phone-icon" />}
            <div className="pwa-download-arrow">
              <FiDownload size={20} />
            </div>
            <div className="pwa-pulse-ring"></div>
            <div className="pwa-pulse-ring delay"></div>
          </div>
        </div>

        <div className="pwa-modal-body">
          <h2 className="pwa-modal-title">Get the Full Experience</h2>
          <p className="pwa-modal-subtitle">
            Install <strong>MEHFIL-ONE</strong> on your {deviceType} for lightning-fast access, offline capabilities, and a seamless native feel.
          </p>
        </div>

        <div className="pwa-modal-footer">
          {isIOS ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%' }}>
              <p style={{ fontSize: '14px', color: '#4b5563', margin: '0 0 10px 0', lineHeight: '1.5', textAlign: 'center' }}>
                To install, tap the <strong>Share</strong> icon in your browser and select <strong>"Add to Home Screen"</strong>.
              </p>
              <button className="pwa-btn-secondary" onClick={handleDismiss} style={{ width: '100%' }}>
                Got it
              </button>
            </div>
          ) : (
            <>
              <button className="pwa-btn-primary" onClick={handleInstallClick}>
                <span className="pwa-btn-text">Install App Now</span>
                <div className="pwa-btn-shimmer"></div>
              </button>
              <button className="pwa-btn-secondary" onClick={handleDismiss}>
                Continue in Browser
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default InstallPrompt;
