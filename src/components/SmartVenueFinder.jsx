import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { FaWandMagicSparkles } from 'react-icons/fa6';
import { 
    FaTimes, 
    FaUsers, 
    FaRupeeSign, 
    FaMapMarkerAlt, 
    FaStar, 
    FaCheckCircle, 
    FaArrowRight, 
    FaArrowLeft,
    FaRing,
    FaBriefcase,
    FaBirthdayCake,
    FaRocket,
    FaGlassCheers,
    FaCalendarAlt,
    FaPaperPlane,
    FaCheck,
    FaExternalLinkAlt
} from 'react-icons/fa';
import axios from 'axios';
import { API_URL } from '../utils/function';

const EVENT_TYPES = [
    { 
        id: 'Wedding', 
        name: 'Wedding', 
        subtitle: 'Marriage & Mandapams',
        icon: FaRing, 
        gradient: 'linear-gradient(135deg, #FF6B6B 0%, #EE5253 100%)',
        accent: '#e02424',
        bgLight: '#FFF5F5'
    },
    { 
        id: 'Corporate Offsite', 
        name: 'Corporate', 
        subtitle: 'Conferences & Summits',
        icon: FaBriefcase, 
        gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        accent: '#2563eb',
        bgLight: '#EFF6FF'
    },
    { 
        id: 'Birthday', 
        name: 'Birthday', 
        subtitle: 'Family & Milestones',
        icon: FaBirthdayCake, 
        gradient: 'linear-gradient(135deg, #f6d365 0%, #fda085 100%)',
        accent: '#d97706',
        bgLight: '#FFFBEB'
    },
    { 
        id: 'Product Launch', 
        name: 'Product Launch', 
        subtitle: 'Keynotes & Expos',
        icon: FaRocket, 
        gradient: 'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
        accent: '#7c3aed',
        bgLight: '#FAF5FF'
    },
    { 
        id: 'Reception', 
        name: 'Reception / Gala', 
        subtitle: 'Cocktails & Dinners',
        icon: FaGlassCheers, 
        gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
        accent: '#059669',
        bgLight: '#ECFDF5'
    }
];

const POPULAR_CITIES = ['Chennai', 'Coimbatore', 'Madurai', 'Trichy', 'Salem', 'Bangalore'];
const GUEST_PRESETS = [50, 150, 300, 500, 1000];
const BUDGET_PRESETS = [
    { label: '₹50k', value: 50000 },
    { label: '₹1 Lakh', value: 100000 },
    { label: '₹2.5 Lakh', value: 250000 },
    { label: '₹5 Lakh', value: 500000 },
    { label: '₹10 Lakh+', value: 1000000 }
];

const SmartVenueFinder = ({ show, onClose }) => {
    const navigate = useNavigate();
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [results, setResults] = useState(null);

    // Form criteria
    const [formData, setFormData] = useState({
        eventType: 'Wedding',
        guests: '150',
        budget: '100000',
        city: '',
        eventDate: '',
        isDateFlexible: false,
        priority: ''
    });

    // Venues selected for broadcast quote inquiry
    const [selectedVenueIds, setSelectedVenueIds] = useState([]);

    // Lead Capture Form
    const [inquiryForm, setInquiryForm] = useState({
        userName: '',
        userPhone: '',
        userEmail: '',
        notes: ''
    });

    const [inquiryLoading, setInquiryLoading] = useState(false);
    const [inquirySubmitted, setInquirySubmitted] = useState(false);
    const [contactedVenues, setContactedVenues] = useState([]);

    // Pre-fill user data if logged in
    useEffect(() => {
        try {
            const rawUser = localStorage.getItem('user');
            if (rawUser) {
                const user = JSON.parse(rawUser);
                setInquiryForm(prev => ({
                    ...prev,
                    userName: user.fullName || prev.userName,
                    userPhone: user.phone || prev.userPhone,
                    userEmail: user.email || prev.userEmail
                }));
            }
        } catch (e) {
            console.error('Failed to parse stored user:', e);
        }
    }, [show]);

    // Reset state on modal open
    useEffect(() => {
        if (show) {
            setStep(1);
            setResults(null);
            setInquirySubmitted(false);
        }
    }, [show]);

    // Prevent background body scroll & completely hide navbar while modal is open
    useEffect(() => {
        const navElements = document.querySelectorAll('nav, header, [style*="zIndex: 2000"], [style*="z-index: 2000"]');
        if (show) {
            document.body.style.overflow = 'hidden';
            document.body.classList.add('modal-smart-finder-open');
            navElements.forEach(el => {
                el.style.setProperty('display', 'none', 'important');
            });
        } else {
            document.body.style.overflow = 'unset';
            document.body.classList.remove('modal-smart-finder-open');
            navElements.forEach(el => {
                el.style.display = '';
            });
        }
        return () => {
            document.body.style.overflow = 'unset';
            document.body.classList.remove('modal-smart-finder-open');
            navElements.forEach(el => {
                el.style.display = '';
            });
        };
    }, [show]);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleInquiryChange = (e) => {
        setInquiryForm({
            ...inquiryForm,
            [e.target.name]: e.target.value
        });
    };

    const handleNext = () => setStep(prev => Math.min(4, prev + 1));
    const handlePrev = () => setStep(prev => Math.max(1, prev - 1));

    const handleSelectVenue = (venueId) => {
        setSelectedVenueIds(prev => 
            prev.includes(venueId) ? prev.filter(id => id !== venueId) : [...prev, venueId]
        );
    };

    const getTomorrowDate = () => {
        const d = new Date();
        d.setDate(d.getDate() + 1);
        return d.toISOString().split('T')[0];
    };

    const handleSubmit = async () => {
        setLoading(true);
        try {
            const queryParams = {
                eventType: formData.eventType,
                guests: formData.guests,
                budget: formData.budget,
                city: formData.city,
                priority: formData.priority,
                ...(formData.eventDate && !formData.isDateFlexible ? { eventDate: formData.eventDate } : {})
            };

            const params = new URLSearchParams(queryParams).toString();
            const res = await axios.get(`${API_URL}/mahals/smart-match?${params}`);
            const data = res.data || [];
            setResults(data);

            setSelectedVenueIds(data.map(v => v._id));

            const formattedDate = formData.eventDate && !formData.isDateFlexible 
                ? new Date(formData.eventDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                : 'Flexible Date';
            setInquiryForm(prev => ({
                ...prev,
                notes: `Looking for venue availability for ${formData.eventType} (${formattedDate}). Expected: ${formData.guests || '150'} guests with budget ~₹${formData.budget ? Number(formData.budget).toLocaleString('en-IN') : '1,00,000'}. Please send your best quotation proposal.`
            }));

            setStep(4);
        } catch (error) {
            console.error("Smart Match Error:", error);
            alert("Something went wrong while finding venues. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleSendInquiry = async (e) => {
        e.preventDefault();
        if (selectedVenueIds.length === 0) {
            alert("Please select at least one venue to receive a quotation.");
            return;
        }
        if (!inquiryForm.userName.trim() || !inquiryForm.userPhone.trim()) {
            alert("Please provide your Name and Mobile Number.");
            return;
        }

        setInquiryLoading(true);
        try {
            let userId = null;
            try {
                const storedUser = JSON.parse(localStorage.getItem('user'));
                userId = storedUser?._id || null;
            } catch (err) {}

            const payload = {
                venueIds: selectedVenueIds,
                userName: inquiryForm.userName,
                userPhone: inquiryForm.userPhone,
                userEmail: inquiryForm.userEmail,
                eventType: formData.eventType,
                eventDate: formData.isDateFlexible ? '' : formData.eventDate,
                guests: formData.guests,
                budget: formData.budget,
                city: formData.city,
                notes: inquiryForm.notes,
                userId
            };

            const res = await axios.post(`${API_URL}/mahals/smart-match/inquire`, payload);
            setContactedVenues(res.data.contactedVenues || []);
            setInquirySubmitted(true);
        } catch (error) {
            console.error("Broadcast Inquiry Error:", error);
            alert(error.response?.data?.msg || "Failed to broadcast inquiry. Please try again.");
        } finally {
            setInquiryLoading(false);
        }
    };

    if (!show) return null;

    return createPortal(
        <div 
            className="smart-matcher-modal-overlay"
            style={{ 
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: 'rgba(10, 15, 25, 0.85)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                zIndex: 999999, // Ensure it is above the Navbar (which has zIndex: 2000/3000)
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '16px'
            }}
        >
            <div 
                className="smart-matcher-dialog"
                style={{
                    width: '100%',
                    maxWidth: '980px',
                    maxHeight: '92vh',
                    backgroundColor: '#ffffff',
                    borderRadius: '24px',
                    boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255,255,255,0.1)',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                    animation: 'smartModalPop 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
                }}
            >
                {/* 1. Header */}
                <div 
                    style={{
                        background: 'linear-gradient(135deg, #111827 0%, #1f2937 100%)',
                        color: '#ffffff',
                        padding: '18px 28px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderBottom: '1px solid rgba(255,255,255,0.08)'
                    }}
                >
                    <div className="d-flex align-items-center gap-3">
                        <div 
                            style={{
                                width: '42px',
                                height: '42px',
                                borderRadius: '12px',
                                background: 'linear-gradient(135deg, #dc2626 0%, #991b1b 100%)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: '#ffffff',
                                boxShadow: '0 4px 12px rgba(220, 38, 38, 0.4)'
                            }}
                        >
                            <FaWandMagicSparkles size={20} />
                        </div>
                        <div>
                            <div className="d-flex align-items-center gap-2">
                                <h5 className="fw-bold mb-0 text-white" style={{ letterSpacing: '-0.3px' }}>
                                    Help Me Find a Venue
                                </h5>
                                <span 
                                    style={{
                                        fontSize: '11px',
                                        padding: '2px 8px',
                                        borderRadius: '20px',
                                        background: 'rgba(220, 38, 38, 0.2)',
                                        color: '#f87171',
                                        fontWeight: '700',
                                        letterSpacing: '0.5px',
                                        textTransform: 'uppercase'
                                    }}
                                >
                                    AI Smart Matcher
                                </span>
                            </div>
                            <small style={{ color: '#9ca3af', fontSize: '13px' }}>
                                Answer 3 quick questions to discover your best-matched venues & get instant quotes
                            </small>
                        </div>
                    </div>

                    <button 
                        type="button" 
                        onClick={onClose}
                        style={{
                            background: 'rgba(255,255,255,0.08)',
                            border: 'none',
                            color: '#ffffff',
                            width: '36px',
                            height: '36px',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(220,38,38,0.8)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}
                        title="Close"
                    >
                        <FaTimes size={15} />
                    </button>
                </div>

                {/* 2. Stepper Progress Bar */}
                <div style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb', padding: '14px 28px' }}>
                    <div className="d-flex justify-content-between align-items-center mx-auto" style={{ maxWidth: '780px' }}>
                        {[
                            { num: 1, label: 'Event Occasion' },
                            { num: 2, label: 'Guests & Budget' },
                            { num: 3, label: 'Location & Date' },
                            { num: 4, label: 'Top Recommendations' }
                        ].map((s, idx) => {
                            const isCurrent = step === s.num;
                            const isDone = step > s.num;
                            return (
                                <React.Fragment key={s.num}>
                                    <div className="d-flex align-items-center gap-2">
                                        <div 
                                            style={{
                                                width: '28px',
                                                height: '28px',
                                                borderRadius: '50%',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                fontSize: '12px',
                                                fontWeight: '700',
                                                transition: 'all 0.3s ease',
                                                backgroundColor: isDone ? '#10b981' : isCurrent ? '#dc2626' : '#e5e7eb',
                                                color: isDone || isCurrent ? '#ffffff' : '#6b7280',
                                                boxShadow: isCurrent ? '0 0 0 4px rgba(220, 38, 38, 0.15)' : 'none'
                                            }}
                                        >
                                            {isDone ? <FaCheck size={10} /> : s.num}
                                        </div>
                                        <span 
                                            className="d-none d-sm-inline"
                                            style={{
                                                fontSize: '13px',
                                                fontWeight: isCurrent ? '700' : '500',
                                                color: isCurrent ? '#111827' : isDone ? '#10b981' : '#9ca3af'
                                            }}
                                        >
                                            {s.label}
                                        </span>
                                    </div>
                                    {idx < 3 && (
                                        <div 
                                            style={{
                                                flex: 1,
                                                height: '2px',
                                                margin: '0 12px',
                                                backgroundColor: step > idx + 1 ? '#10b981' : '#e5e7eb',
                                                transition: 'all 0.3s ease'
                                            }}
                                            className="d-none d-md-block"
                                        />
                                    )}
                                </React.Fragment>
                            );
                        })}
                    </div>
                </div>

                {/* 3. Modal Scrollable Body */}
                <div 
                    style={{
                        padding: '24px 28px',
                        overflowY: 'auto',
                        flex: 1,
                        backgroundColor: '#ffffff'
                    }}
                >
                    {/* STEP 1: EVENT TYPE */}
                    {step === 1 && (
                        <div className="animate-fade-in text-center mx-auto" style={{ maxWidth: '820px' }}>
                            <div className="mb-4">
                                <h4 className="fw-bold mb-2 text-dark" style={{ letterSpacing: '-0.3px' }}>
                                    What kind of event are you hosting?
                                </h4>
                                <p className="text-muted small mb-0">
                                    We tailor venue capacities, hall formats, and equipment recommendations for your specific occasion.
                                </p>
                            </div>

                            {/* 5 Event Cards Grid */}
                            <div className="row g-3 justify-content-center mb-2">
                                {EVENT_TYPES.map((evt) => {
                                    const Icon = evt.icon;
                                    const isSelected = formData.eventType === evt.id;
                                    return (
                                        <div key={evt.id} className="col-6 col-md-4 col-lg">
                                            <div
                                                onClick={() => setFormData(prev => ({ ...prev, eventType: evt.id }))}
                                                style={{
                                                    cursor: 'pointer',
                                                    padding: '20px 14px',
                                                    borderRadius: '16px',
                                                    backgroundColor: isSelected ? evt.bgLight : '#f9fafb',
                                                    border: isSelected ? `2px solid ${evt.accent}` : '2px solid #f3f4f6',
                                                    transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                                                    boxShadow: isSelected ? `0 10px 20px -5px ${evt.accent}30` : 'none',
                                                    transform: isSelected ? 'translateY(-3px)' : 'none',
                                                    height: '100%',
                                                    display: 'flex',
                                                    flexDirection: 'column',
                                                    alignItems: 'center',
                                                    textAlign: 'center',
                                                    position: 'relative'
                                                }}
                                                onMouseEnter={(e) => {
                                                    if (!isSelected) {
                                                        e.currentTarget.style.borderColor = '#d1d5db';
                                                        e.currentTarget.style.transform = 'translateY(-2px)';
                                                    }
                                                }}
                                                onMouseLeave={(e) => {
                                                    if (!isSelected) {
                                                        e.currentTarget.style.borderColor = '#f3f4f6';
                                                        e.currentTarget.style.transform = 'none';
                                                    }
                                                }}
                                            >
                                                {/* Selected Check Badge */}
                                                {isSelected && (
                                                    <div 
                                                        style={{
                                                            position: 'absolute',
                                                            top: '8px',
                                                            right: '8px',
                                                            width: '18px',
                                                            height: '18px',
                                                            borderRadius: '50%',
                                                            backgroundColor: evt.accent,
                                                            color: '#ffffff',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            fontSize: '10px'
                                                        }}
                                                    >
                                                        <FaCheck />
                                                    </div>
                                                )}

                                                {/* Icon Box */}
                                                <div 
                                                    style={{
                                                        width: '52px',
                                                        height: '52px',
                                                        borderRadius: '14px',
                                                        background: evt.gradient,
                                                        color: '#ffffff',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        marginBottom: '14px',
                                                        boxShadow: `0 6px 14px -3px ${evt.accent}40`
                                                    }}
                                                >
                                                    <Icon size={24} />
                                                </div>

                                                <h6 className="fw-bold mb-1 text-dark" style={{ fontSize: '14px' }}>
                                                    {evt.name}
                                                </h6>
                                                <small style={{ color: '#6b7280', fontSize: '11px', lineHeight: '1.3' }}>
                                                    {evt.subtitle}
                                                </small>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* STEP 2: GUESTS & BUDGET */}
                    {step === 2 && (
                        <div className="animate-fade-in mx-auto" style={{ maxWidth: '640px' }}>
                            <div className="text-center mb-4">
                                <h4 className="fw-bold mb-2 text-dark" style={{ letterSpacing: '-0.3px' }}>
                                    Guest Count & Budget Range
                                </h4>
                                <p className="text-muted small mb-0">
                                    We filter out halls that can't fit your guests or exceed your planned budget.
                                </p>
                            </div>

                            <div 
                                style={{
                                    backgroundColor: '#f9fafb',
                                    borderRadius: '18px',
                                    padding: '24px',
                                    border: '1px solid #e5e7eb'
                                }}
                            >
                                {/* Guest Count */}
                                <div className="mb-4">
                                    <div className="d-flex justify-content-between align-items-center mb-2">
                                        <label className="fw-bold small text-dark d-flex align-items-center gap-2 mb-0">
                                            <FaUsers className="text-danger" /> Expected Number of Guests
                                        </label>
                                        <span className="badge bg-danger bg-opacity-10 text-danger fw-semibold px-2 py-1">
                                            {formData.guests || 0} pax
                                        </span>
                                    </div>

                                    <div className="input-group input-group-lg mb-2">
                                        <span className="input-group-text bg-white border-end-0 text-muted">
                                            <FaUsers />
                                        </span>
                                        <input 
                                            type="number" 
                                            name="guests" 
                                            className="form-control border-start-0" 
                                            placeholder="e.g. 250" 
                                            value={formData.guests} 
                                            onChange={handleChange} 
                                            autoFocus
                                            style={{ fontSize: '16px', fontWeight: '600' }}
                                        />
                                        <span className="input-group-text bg-white text-muted small">Guests</span>
                                    </div>

                                    {/* Presets */}
                                    <div className="d-flex flex-wrap gap-2 pt-1">
                                        {GUEST_PRESETS.map((count) => (
                                            <button
                                                key={count}
                                                type="button"
                                                onClick={() => setFormData(prev => ({ ...prev, guests: count.toString() }))}
                                                style={{
                                                    fontSize: '12px',
                                                    padding: '5px 14px',
                                                    borderRadius: '20px',
                                                    border: formData.guests === count.toString() ? '1.5px solid #dc2626' : '1px solid #d1d5db',
                                                    backgroundColor: formData.guests === count.toString() ? '#fee2e2' : '#ffffff',
                                                    color: formData.guests === count.toString() ? '#dc2626' : '#4b5563',
                                                    fontWeight: '600',
                                                    cursor: 'pointer',
                                                    transition: 'all 0.2s ease'
                                                }}
                                            >
                                                {count} pax
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <hr style={{ borderColor: '#e5e7eb', margin: '20px 0' }} />

                                {/* Budget */}
                                <div>
                                    <div className="d-flex justify-content-between align-items-center mb-2">
                                        <label className="fw-bold small text-dark d-flex align-items-center gap-2 mb-0">
                                            <FaRupeeSign className="text-danger" /> Total Target Rental Budget
                                        </label>
                                        <span className="badge bg-success bg-opacity-10 text-success fw-semibold px-2 py-1">
                                            ₹{formData.budget ? Number(formData.budget).toLocaleString('en-IN') : '0'}
                                        </span>
                                    </div>

                                    <div className="input-group input-group-lg mb-2">
                                        <span className="input-group-text bg-white border-end-0 text-muted">
                                            <FaRupeeSign />
                                        </span>
                                        <input 
                                            type="number" 
                                            name="budget" 
                                            className="form-control border-start-0" 
                                            placeholder="e.g. 100000" 
                                            value={formData.budget} 
                                            onChange={handleChange} 
                                            style={{ fontSize: '16px', fontWeight: '600' }}
                                        />
                                        <span className="input-group-text bg-white text-muted small">INR</span>
                                    </div>

                                    {/* Presets */}
                                    <div className="d-flex flex-wrap gap-2 pt-1">
                                        {BUDGET_PRESETS.map((b) => (
                                            <button
                                                key={b.value}
                                                type="button"
                                                onClick={() => setFormData(prev => ({ ...prev, budget: b.value.toString() }))}
                                                style={{
                                                    fontSize: '12px',
                                                    padding: '5px 14px',
                                                    borderRadius: '20px',
                                                    border: formData.budget === b.value.toString() ? '1.5px solid #059669' : '1px solid #d1d5db',
                                                    backgroundColor: formData.budget === b.value.toString() ? '#d1fae5' : '#ffffff',
                                                    color: formData.budget === b.value.toString() ? '#059669' : '#4b5563',
                                                    fontWeight: '600',
                                                    cursor: 'pointer',
                                                    transition: 'all 0.2s ease'
                                                }}
                                            >
                                                {b.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* STEP 3: LOCATION & DATE */}
                    {step === 3 && (
                        <div className="animate-fade-in mx-auto" style={{ maxWidth: '640px' }}>
                            <div className="text-center mb-4">
                                <h4 className="fw-bold mb-2 text-dark" style={{ letterSpacing: '-0.3px' }}>
                                    Preferred Location & Event Date
                                </h4>
                                <p className="text-muted small mb-0">
                                    We check real-time availability and proximity to your desired city or locality.
                                </p>
                            </div>

                            <div 
                                style={{
                                    backgroundColor: '#f9fafb',
                                    borderRadius: '18px',
                                    padding: '24px',
                                    border: '1px solid #e5e7eb'
                                }}
                            >
                                {/* Location */}
                                <div className="mb-4">
                                    <label className="fw-bold small text-dark d-flex align-items-center gap-2 mb-2">
                                        <FaMapMarkerAlt className="text-danger" /> City / Preferred Area
                                    </label>
                                    <div className="input-group mb-2">
                                        <span className="input-group-text bg-white border-end-0 text-muted">
                                            <FaMapMarkerAlt />
                                        </span>
                                        <input 
                                            type="text" 
                                            name="city" 
                                            className="form-control border-start-0" 
                                            placeholder="e.g. Chennai, Madurai, Anna Nagar..." 
                                            value={formData.city} 
                                            onChange={handleChange} 
                                            autoFocus
                                            style={{ fontSize: '15px' }}
                                        />
                                    </div>

                                    <div className="d-flex flex-wrap gap-2">
                                        {POPULAR_CITIES.map(c => (
                                            <button
                                                key={c}
                                                type="button"
                                                onClick={() => setFormData(prev => ({ ...prev, city: c }))}
                                                style={{
                                                    fontSize: '12px',
                                                    padding: '4px 12px',
                                                    borderRadius: '20px',
                                                    border: formData.city.toLowerCase() === c.toLowerCase() ? '1.5px solid #dc2626' : '1px solid #e5e7eb',
                                                    backgroundColor: formData.city.toLowerCase() === c.toLowerCase() ? '#fee2e2' : '#ffffff',
                                                    color: formData.city.toLowerCase() === c.toLowerCase() ? '#dc2626' : '#4b5563',
                                                    fontWeight: '600',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                {c}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Event Date */}
                                <div className="mb-4">
                                    <label className="fw-bold small text-dark d-flex align-items-center gap-2 mb-2">
                                        <FaCalendarAlt className="text-danger" /> Event Date
                                    </label>
                                    <div className="input-group mb-2">
                                        <span className="input-group-text bg-white border-end-0 text-muted">
                                            <FaCalendarAlt />
                                        </span>
                                        <input 
                                            type="date" 
                                            name="eventDate" 
                                            min={getTomorrowDate()}
                                            disabled={formData.isDateFlexible}
                                            className="form-control border-start-0" 
                                            value={formData.eventDate} 
                                            onChange={handleChange} 
                                            style={{ fontSize: '15px' }}
                                        />
                                    </div>
                                    <div className="form-check">
                                        <input 
                                            className="form-check-input" 
                                            type="checkbox" 
                                            id="smartDateFlexible" 
                                            name="isDateFlexible" 
                                            checked={formData.isDateFlexible} 
                                            onChange={handleChange} 
                                        />
                                        <label className="form-check-label small text-muted cursor-pointer" htmlFor="smartDateFlexible">
                                            My event dates are flexible (check all available venues)
                                        </label>
                                    </div>
                                </div>

                                {/* Priority Feature */}
                                <div>
                                    <label className="fw-bold small text-dark mb-2 d-block">
                                        Must-Have Venue Feature (Optional)
                                    </label>
                                    <select 
                                        name="priority" 
                                        className="form-select" 
                                        value={formData.priority} 
                                        onChange={handleChange}
                                        style={{ fontSize: '14px' }}
                                    >
                                        <option value="">No specific requirement (Show all)</option>
                                        <option value="luxury">Luxury / Central AC Required</option>
                                        <option value="food">In-house Catering Services Included</option>
                                        <option value="parking">Spacious Vehicle Parking Space</option>
                                        <option value="corporate">Corporate Tech (Wi-Fi, Projectors, AV)</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* STEP 4: RESULTS & BROADCAST QUOTE INQUIRY */}
                    {step === 4 && (
                        <div className="animate-fade-in mx-auto" style={{ maxWidth: '920px' }}>
                            <div className="text-center mb-4">
                                <h4 className="fw-bold mb-1 text-dark" style={{ letterSpacing: '-0.3px' }}>
                                    ✨ We Found Your Top 3 Best-Matching Venues!
                                </h4>
                                <p className="text-muted small mb-0">
                                    Matched for your <strong>{formData.eventType}</strong> ({formData.guests} guests, target budget: ₹{formData.budget ? Number(formData.budget).toLocaleString('en-IN') : 'Flexible'}).
                                </p>
                            </div>

                            {results && results.length > 0 ? (
                                <>
                                    {/* 3 Result Cards */}
                                    <div className="row g-3 mb-4">
                                        {results.map((venue, idx) => {
                                            const isSelected = selectedVenueIds.includes(venue._id);
                                            return (
                                                <div key={venue._id} className="col-12 col-md-4">
                                                    <div 
                                                        style={{
                                                            border: isSelected ? '2px solid #dc2626' : '1px solid #e5e7eb',
                                                            borderRadius: '16px',
                                                            overflow: 'hidden',
                                                            backgroundColor: '#ffffff',
                                                            boxShadow: isSelected ? '0 10px 25px -5px rgba(220, 38, 38, 0.15)' : '0 2px 8px rgba(0,0,0,0.05)',
                                                            display: 'flex',
                                                            flexDirection: 'column',
                                                            height: '100%',
                                                            transition: 'all 0.25s ease'
                                                        }}
                                                    >
                                                        {/* Image */}
                                                        <div style={{ position: 'relative', height: '140px', backgroundColor: '#f3f4f6' }}>
                                                            {idx === 0 && (
                                                                <div 
                                                                    style={{
                                                                        position: 'absolute',
                                                                        top: '8px',
                                                                        left: '8px',
                                                                        backgroundColor: '#f59e0b',
                                                                        color: '#ffffff',
                                                                        fontSize: '11px',
                                                                        fontWeight: '700',
                                                                        padding: '3px 8px',
                                                                        borderRadius: '20px',
                                                                        zIndex: 2,
                                                                        boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
                                                                    }}
                                                                >
                                                                    <FaStar className="me-1" size={10} /> #1 Best Match
                                                                </div>
                                                            )}
                                                            <div 
                                                                style={{
                                                                    position: 'absolute',
                                                                    top: '8px',
                                                                    right: '8px',
                                                                    backgroundColor: 'rgba(17, 24, 39, 0.85)',
                                                                    backdropFilter: 'blur(4px)',
                                                                    color: '#ffffff',
                                                                    fontSize: '11px',
                                                                    fontWeight: '700',
                                                                    padding: '3px 8px',
                                                                    borderRadius: '20px',
                                                                    zIndex: 2
                                                                }}
                                                            >
                                                                {venue.matchScore}% Match
                                                            </div>
                                                            <img 
                                                                src={`${API_URL.replace('/api', '')}/${venue.coverImage}`} 
                                                                alt={venue.mahalName} 
                                                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                                            />
                                                        </div>

                                                        {/* Content */}
                                                        <div style={{ padding: '14px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                                                            <div>
                                                                <h6 className="fw-bold mb-1 text-truncate text-dark" title={venue.mahalName}>
                                                                    {venue.mahalName}
                                                                </h6>
                                                                <p className="small text-muted mb-2 text-truncate">
                                                                    <FaMapMarkerAlt className="text-danger me-1" size={11} />
                                                                    {venue.city}, {venue.district}
                                                                </p>

                                                                <div 
                                                                    style={{
                                                                        backgroundColor: '#f9fafb',
                                                                        borderRadius: '10px',
                                                                        padding: '8px 10px',
                                                                        marginBottom: '10px',
                                                                        display: 'flex',
                                                                        justifyContent: 'space-between',
                                                                        alignItems: 'center'
                                                                    }}
                                                                >
                                                                    <div>
                                                                        <span style={{ fontSize: '10px', color: '#6b7280', display: 'block', textTransform: 'uppercase' }}>Rent</span>
                                                                        <span className="fw-bold text-danger" style={{ fontSize: '13px' }}>
                                                                            ₹{venue.fullDayPrice?.toLocaleString('en-IN')}
                                                                        </span>
                                                                    </div>
                                                                    <div className="text-end">
                                                                        <span style={{ fontSize: '10px', color: '#6b7280', display: 'block', textTransform: 'uppercase' }}>Seating</span>
                                                                        <span className="fw-bold text-dark" style={{ fontSize: '13px' }}>
                                                                            {venue.seatingCapacity} pax
                                                                        </span>
                                                                    </div>
                                                                </div>

                                                                {/* Highlight Badges */}
                                                                <div className="d-flex flex-column gap-1 mb-2">
                                                                    {(venue.matchReasons || []).slice(0, 2).map((reason, rIdx) => (
                                                                        <span 
                                                                            key={rIdx} 
                                                                            style={{ fontSize: '11px', color: '#059669', display: 'flex', alignItems: 'center', gap: '4px' }}
                                                                        >
                                                                            <FaCheck size={9} /> {reason}
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            </div>

                                                            {/* Bottom Selector & View Link */}
                                                            <div className="d-flex justify-content-between align-items-center pt-2 border-top">
                                                                <label 
                                                                    style={{ fontSize: '12px', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                                                                >
                                                                    <input 
                                                                        type="checkbox"
                                                                        className="form-check-input"
                                                                        style={{ cursor: 'pointer' }}
                                                                        checked={isSelected}
                                                                        onChange={() => handleSelectVenue(venue._id)}
                                                                    />
                                                                    Request Quote
                                                                </label>
                                                                <button 
                                                                    type="button" 
                                                                    className="btn btn-sm btn-link p-0 text-danger text-decoration-none fw-bold"
                                                                    style={{ fontSize: '12px' }}
                                                                    onClick={() => {
                                                                        onClose();
                                                                        navigate(`/venue/${venue._id}`);
                                                                    }}
                                                                >
                                                                    View Details <FaExternalLinkAlt size={9} />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {/* Broadcast Quote Inquiry Form */}
                                    <div 
                                        style={{
                                            borderRadius: '18px',
                                            border: '1.5px solid #fecaca',
                                            backgroundColor: '#fff5f5',
                                            padding: '20px 24px'
                                        }}
                                    >
                                        {inquirySubmitted ? (
                                            <div className="text-center py-3 animate-fade-in">
                                                <div 
                                                    style={{
                                                        width: '54px',
                                                        height: '54px',
                                                        borderRadius: '50%',
                                                        backgroundColor: '#d1fae5',
                                                        color: '#059669',
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        marginBottom: '12px'
                                                    }}
                                                >
                                                    <FaCheckCircle size={28} />
                                                </div>
                                                <h5 className="fw-bold text-success mb-1">
                                                    Quote Requests Successfully Dispatched!
                                                </h5>
                                                <p className="small text-muted mb-3" style={{ maxWidth: '500px', margin: '0 auto' }}>
                                                    Your event requirements were broadcasted to:
                                                </p>
                                                <div className="d-flex justify-content-center flex-wrap gap-2 mb-3">
                                                    {contactedVenues.map((vName, idx) => (
                                                        <span key={idx} className="badge bg-white text-dark border px-3 py-2 rounded-pill fw-semibold">
                                                            ✓ {vName}
                                                        </span>
                                                    ))}
                                                </div>
                                                <p className="x-small text-muted mb-3">
                                                    The venue managers will call or email you directly with formal quotation breakdowns.
                                                </p>
                                                <button 
                                                    className="btn btn-danger rounded-pill px-4 fw-bold"
                                                    onClick={onClose}
                                                >
                                                    Done
                                                </button>
                                            </div>
                                        ) : (
                                            <form onSubmit={handleSendInquiry}>
                                                <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                                                    <div>
                                                        <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-2">
                                                            <FaPaperPlane className="text-danger" /> 
                                                            Get Formal Quotations from All {selectedVenueIds.length} Selected Venue(s)
                                                        </h6>
                                                        <small className="text-muted">
                                                            Venue managers will prepare and send custom pricing proposals directly to you.
                                                        </small>
                                                    </div>
                                                    <span className="badge bg-danger rounded-pill px-3 py-1">
                                                        {selectedVenueIds.length} Venues Selected
                                                    </span>
                                                </div>

                                                <div className="row g-2 mb-3">
                                                    <div className="col-12 col-md-4">
                                                        <input 
                                                            type="text" 
                                                            name="userName" 
                                                            required 
                                                            placeholder="Your Full Name *" 
                                                            className="form-control form-control-sm"
                                                            value={inquiryForm.userName} 
                                                            onChange={handleInquiryChange} 
                                                        />
                                                    </div>
                                                    <div className="col-12 col-md-4">
                                                        <input 
                                                            type="tel" 
                                                            name="userPhone" 
                                                            required 
                                                            placeholder="Mobile Number *" 
                                                            className="form-control form-control-sm"
                                                            value={inquiryForm.userPhone} 
                                                            onChange={handleInquiryChange} 
                                                        />
                                                    </div>
                                                    <div className="col-12 col-md-4">
                                                        <input 
                                                            type="email" 
                                                            name="userEmail" 
                                                            placeholder="Email Address" 
                                                            className="form-control form-control-sm"
                                                            value={inquiryForm.userEmail} 
                                                            onChange={handleInquiryChange} 
                                                        />
                                                    </div>
                                                    <div className="col-12">
                                                        <textarea 
                                                            name="notes" 
                                                            rows="2" 
                                                            placeholder="Any special requirements..." 
                                                            className="form-control form-control-sm"
                                                            value={inquiryForm.notes} 
                                                            onChange={handleInquiryChange}
                                                        ></textarea>
                                                    </div>
                                                </div>

                                                <div className="d-flex justify-content-end">
                                                    <button 
                                                        type="submit" 
                                                        className="btn btn-danger rounded-pill px-4 py-2 fw-bold d-flex align-items-center gap-2 shadow-sm"
                                                        disabled={inquiryLoading || selectedVenueIds.length === 0}
                                                        style={{ fontSize: '14px' }}
                                                    >
                                                        {inquiryLoading ? (
                                                            <>
                                                                <span className="spinner-border spinner-border-sm" />
                                                                Sending Inquiry...
                                                            </>
                                                        ) : (
                                                            <>
                                                                <FaPaperPlane size={13} /> 
                                                                Send Quote Inquiry to All {selectedVenueIds.length} Venues at Once
                                                            </>
                                                        )}
                                                    </button>
                                                </div>
                                            </form>
                                        )}
                                    </div>
                                </>
                            ) : (
                                <div className="text-center py-5">
                                    <p className="text-muted mb-3">No venues found matching your exact criteria.</p>
                                    <button 
                                        className="btn btn-outline-dark rounded-pill px-4 fw-bold"
                                        onClick={() => setStep(1)}
                                    >
                                        Adjust Requirements
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* 4. Fixed Pinned Footer (Never scrolls away!) */}
                {step < 4 && (
                    <div 
                        style={{
                            background: '#f9fafb',
                            borderTop: '1px solid #e5e7eb',
                            padding: '14px 28px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between'
                        }}
                    >
                        {step > 1 ? (
                            <button 
                                type="button"
                                className="btn btn-outline-secondary rounded-pill px-4 fw-semibold"
                                onClick={handlePrev}
                                style={{ fontSize: '14px' }}
                            >
                                <FaArrowLeft className="me-2" size={12} /> Back
                            </button>
                        ) : (
                            <div />
                        )}

                        {step < 3 ? (
                            <button 
                                type="button"
                                className="btn btn-danger rounded-pill px-5 py-2 fw-bold shadow-sm d-flex align-items-center gap-2"
                                onClick={handleNext}
                                style={{ fontSize: '14px', backgroundColor: '#dc2626' }}
                            >
                                Continue <FaArrowRight size={12} />
                            </button>
                        ) : (
                            <button 
                                type="button"
                                className="btn btn-danger rounded-pill px-5 py-2 fw-bold shadow-sm d-flex align-items-center gap-2"
                                onClick={handleSubmit}
                                disabled={loading}
                                style={{ fontSize: '14px', backgroundColor: '#dc2626' }}
                            >
                                {loading ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm" />
                                        Finding Matches...
                                    </>
                                ) : (
                                    <>
                                        <FaWandMagicSparkles size={14} /> Find My Matching Venues
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                )}
            </div>

            <style>{`
                body.modal-smart-finder-open nav,
                body.modal-smart-finder-open header,
                body.modal-smart-finder-open [style*="zIndex: 2000"],
                body.modal-smart-finder-open [style*="z-index: 2000"] {
                    display: none !important;
                    visibility: hidden !important;
                    opacity: 0 !important;
                    pointer-events: none !important;
                }
                @keyframes smartModalPop {
                    from { opacity: 0; transform: scale(0.96) translateY(12px); }
                    to { opacity: 1; transform: scale(1) translateY(0); }
                }
                .animate-fade-in {
                    animation: smartFadeIn 0.3s ease-out;
                }
                @keyframes smartFadeIn {
                    from { opacity: 0; transform: translateY(6px); }
                    to { opacity: 1; transform: translateY(0); }
                }
            `}</style>
        </div>,
        document.body
    );
};

export default SmartVenueFinder;
