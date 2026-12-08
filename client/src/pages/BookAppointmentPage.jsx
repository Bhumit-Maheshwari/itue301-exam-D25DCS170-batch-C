import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ALLOWED_TIME_SLOTS, API_BASE, calculatePayableFee } from '../utils/api';

function getTodayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [date, setDate] = useState(getTodayISO);
  const [timeSlot, setTimeSlot] = useState(ALLOWED_TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedAppointmentNo, setBookedAppointmentNo] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadDoctors() {
      setLoadingDoctors(true);
      setLoadError('');

      try {
        const res = await fetch(`${API_BASE}/api/v1/doctors`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });

        if (res.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        if (!res.ok) {
          throw new Error(`Failed to load doctors (HTTP ${res.status})`);
        }

        const data = await res.json();
        const list = Array.isArray(data) ? data : data.doctors || data.data || [];
        if (!cancelled) {
          setDoctors(list);
          if (list.length > 0) {
            setSelectedDoctorId(list[0]._id);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err.message || 'Unable to load doctors. Please try again.');
        }
      } finally {
        if (!cancelled) {
          setLoadingDoctors(false);
        }
      }
    }

    loadDoctors();
    return () => {
      cancelled = true;
    };
  }, [token, logout, navigate]);

  // Derived directly during render from selected doctor and visitType (not stored in state)
  const selectedDoctor = doctors.find((doc) => doc._id === selectedDoctorId) || null;
  const payableFee = selectedDoctor
    ? calculatePayableFee(selectedDoctor.consultationFee, visitType)
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedAppointmentNo('');

    if (!selectedDoctor) {
      setError('Please select a doctor.');
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch(`${API_BASE}/api/v1/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          doctorId: selectedDoctorId,
          date,
          timeSlot,
          visitType,
        }),
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || `Booking failed (HTTP ${res.status})`);
      }

      const apptNo = data.appointment?.appointmentNo || data.appointmentNo || data.data?.appointmentNo;
      setBookedAppointmentNo(apptNo || 'Confirmed');
    } catch (err) {
      setError(err.message || 'Could not create appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>Book Appointment</h1>
        <p className="subtitle">
          Select your specialist, preferred slot, and visit mode. Video visits receive a 20% discount.
        </p>
      </div>

      <div className="card form-card">
        {loadingDoctors ? (
          <div className="loading-state" role="status">
            Loading available doctors...
          </div>
        ) : loadError ? (
          <div className="alert alert-error" role="alert">
            {loadError}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="form-stack">
            {error && (
              <div className="alert alert-error" role="alert">
                {error}
              </div>
            )}

            {bookedAppointmentNo && (
              <div className="alert alert-success" role="status">
                Appointment booked! Your appointment number is{' '}
                <strong>{bookedAppointmentNo}</strong>.{' '}
                <Link to="/my-appointments" className="inline-link">
                  View My Appointments
                </Link>
              </div>
            )}

            <label className="field">
              <span>Doctor</span>
              <select
                value={selectedDoctorId}
                onChange={(e) => setSelectedDoctorId(e.target.value)}
                required
              >
                <option value="" disabled>
                  Select a doctor
                </option>
                {doctors.map((doc) => (
                  <option key={doc._id} value={doc._id} disabled={doc.isAvailable === false}>
                    {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                    {doc.isAvailable === false ? ' [Unavailable]' : ''}
                  </option>
                ))}
              </select>
            </label>

            <div className="form-row">
              <label className="field">
                <span>Date</span>
                <input
                  type="date"
                  value={date}
                  min={getTodayISO()}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </label>

              <label className="field">
                <span>Time Slot</span>
                <select
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  required
                >
                  {ALLOWED_TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <fieldset className="field visit-type-group">
              <legend>Visit Type</legend>
              <div className="radio-options">
                <label className={`radio-pill ${visitType === 'in-person' ? 'active' : ''}`}>
                  <input
                    type="radio"
                    name="visitType"
                    value="in-person"
                    checked={visitType === 'in-person'}
                    onChange={(e) => setVisitType(e.target.value)}
                  />
                  <span>In-Person (100% fee)</span>
                </label>
                <label className={`radio-pill ${visitType === 'video' ? 'active' : ''}`}>
                  <input
                    type="radio"
                    name="visitType"
                    value="video"
                    checked={visitType === 'video'}
                    onChange={(e) => setVisitType(e.target.value)}
                  />
                  <span>Video (80% fee)</span>
                </label>
              </div>
            </fieldset>

            <div className="fee-banner" aria-live="polite">
              <span>Payable fee: ₹{selectedDoctor ? payableFee : '___'}</span>
              {selectedDoctor && visitType === 'video' && (
                <small className="fee-note">
                  (20% video discount applied on ₹{selectedDoctor.consultationFee})
                </small>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !selectedDoctor}
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
