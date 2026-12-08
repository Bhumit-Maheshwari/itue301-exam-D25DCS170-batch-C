import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ALLOWED_TIME_SLOTS,
  API_BASE,
  DEMO_DOCTORS,
  calculatePayableFee,
  getDemoAppointments,
  isDemoToken,
  saveDemoAppointments,
} from '../utils/api';

function getTodayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default function BookAppointmentPage() {
  const { token, user } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorLoadNotice, setDoctorLoadNotice] = useState('');

  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [date, setDate] = useState(getTodayISO);
  const [timeSlot, setTimeSlot] = useState(ALLOWED_TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadDoctors() {
      setLoadingDoctors(true);
      setDoctorLoadNotice('');

      if (isDemoToken(token)) {
        if (!cancelled) {
          setDoctors(DEMO_DOCTORS);
          setSelectedDoctorId(DEMO_DOCTORS[0]?._id || '');
          setDoctorLoadNotice('Showing demo doctor directory (offline preview mode).');
          setLoadingDoctors(false);
        }
        return;
      }

      try {
        const res = await fetch(`${API_BASE}/api/v1/doctors`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (!res.ok) {
          throw new Error(`Failed to load doctors (HTTP ${res.status})`);
        }
        const data = await res.json();
        const list = Array.isArray(data) ? data : data.doctors || [];
        if (!cancelled) {
          setDoctors(list);
          if (list.length > 0) {
            setSelectedDoctorId(list[0]._id);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setDoctors(DEMO_DOCTORS);
          setSelectedDoctorId(DEMO_DOCTORS[0]?._id || '');
          setDoctorLoadNotice(
            `Could not reach GET /api/v1/doctors (${err.message}). Loaded sample doctors so you can preview the form.`
          );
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
  }, [token]);

  // Derived directly during render from selected doctor and visitType (not stored in state)
  const selectedDoctor = doctors.find((doc) => doc._id === selectedDoctorId) || null;
  const payableFee = selectedDoctor
    ? calculatePayableFee(selectedDoctor.consultationFee, visitType)
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!selectedDoctor) {
      setError('Please select a doctor.');
      return;
    }

    setSubmitting(true);

    if (isDemoToken(token)) {
      const existing = getDemoAppointments();
      const nextNo = `MS-${1001 + existing.length}`;
      const newAppt = {
        appointmentNo: nextNo,
        doctorName: selectedDoctor.name,
        patientName: user?.name || 'Demo Patient',
        date,
        timeSlot,
        visitType,
        status: 'booked',
        fee: payableFee,
      };
      saveDemoAppointments([newAppt, ...existing]);
      setSuccessMsg(`Appointment ${nextNo} booked with ${selectedDoctor.name} for ₹${payableFee}.`);
      setSubmitting(false);
      return;
    }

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

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || `Booking failed (HTTP ${res.status})`);
      }

      const apptNo = data.appointment?.appointmentNo || data.appointmentNo || 'Confirmed';
      setSuccessMsg(`Appointment ${apptNo} booked successfully! Redirecting...`);
      setTimeout(() => navigate('/my-appointments'), 900);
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
        ) : (
          <form onSubmit={handleSubmit} className="form-stack">
            {doctorLoadNotice && (
              <div className="alert alert-info" role="status">
                {doctorLoadNotice}
              </div>
            )}

            {error && (
              <div className="alert alert-error" role="alert">
                {error}
              </div>
            )}

            {successMsg && (
              <div className="alert alert-success" role="status">
                {successMsg}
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

            <button type="submit" className="btn btn-primary" disabled={submitting || !selectedDoctor}>
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
