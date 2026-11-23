import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { FaExchangeAlt } from 'react-icons/fa';

const CompareTray = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [compareCount, setCompareCount] = useState(0);

    const updateCompareCount = () => {
        const storedIds = JSON.parse(localStorage.getItem('compareVenues')) || [];
        setCompareCount(storedIds.length);
    };

    useEffect(() => {
        updateCompareCount();
        window.addEventListener('compareUpdated', updateCompareCount);
        return () => window.removeEventListener('compareUpdated', updateCompareCount);
    }, []);

    const handleClear = () => {
        localStorage.setItem('compareVenues', JSON.stringify([]));
        window.dispatchEvent(new Event('compareUpdated'));
    };

    // Hide completely on the comparison page itself or when no venues are selected
    if (compareCount === 0 || location.pathname === '/compare') return null;

    return (
        <div className="compare-tray-responsive">
            <style>{`
                .compare-tray-responsive {
                    position: fixed;
                    bottom: 24px;
                    right: 24px;
                    background: linear-gradient(135deg, #111827 0%, #1f2937 100%);
                    color: white;
                    padding: 10px 20px;
                    border-radius: 50px;
                    box-shadow: 0 12px 36px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.1);
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    z-index: 9999;
                    animation: compareTraySlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
                }
                @media (max-width: 576px) {
                    .compare-tray-responsive {
                        bottom: 14px;
                        left: 14px;
                        right: 14px;
                        padding: 8px 14px;
                        gap: 8px;
                        justify-content: space-between;
                        border-radius: 36px;
                    }
                }
                @keyframes compareTraySlideUp {
                    from { transform: translateY(100px); opacity: 0; }
                    to { transform: translateY(0); opacity: 1; }
                }
            `}</style>
            
            <div className="d-flex align-items-center gap-2">
                <span 
                    className="badge bg-danger rounded-circle p-0 d-flex align-items-center justify-content-center fw-bold" 
                    style={{ width: '26px', height: '26px', fontSize: '12px' }}
                >
                    {compareCount}
                </span>
                <span className="fw-semibold small text-nowrap">
                    Venues <span className="d-none d-sm-inline">Selected</span>
                </span>
            </div>
            
            <div className="d-flex align-items-center gap-2">
                <button 
                    className="btn btn-sm btn-outline-light rounded-pill px-2 px-sm-3 fw-semibold"
                    onClick={handleClear}
                    style={{ fontSize: '12px' }}
                >
                    Clear
                </button>
                <button 
                    className="btn btn-sm btn-danger rounded-pill px-3 px-sm-4 fw-bold d-flex align-items-center gap-1 shadow-sm text-nowrap"
                    onClick={() => navigate('/compare')}
                    style={{ fontSize: '12px', backgroundColor: '#dc2626' }}
                >
                    <FaExchangeAlt size={11} /> Compare <span className="d-none d-sm-inline">Now</span>
                </button>
            </div>
        </div>
    );
};

export default CompareTray;
