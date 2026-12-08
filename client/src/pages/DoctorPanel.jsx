import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  API_BASE,
  getDemoAppointments,
  isDemoToken,
  saveDemoAppointments,
} from '../utils/api';

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

export default function DoctorPanel() {
  const { token, user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadQueue() {
      setLoading(true);
      setError('');

      if (isDemoToken(token)) {
        if (!cancelled) {
          setAppointments(getDemoAppointments());
          setLoading(false);
        }
        return;
      }

      try {
        const res = await fetch(`${API_BASE}/api/v1/appointments/doctor`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.message || `Failed to load doctor queue (HTTP ${res.status})`);
        }
        const list = Array.isArray(data) ? data : data.appointments || [];
        if (!cancelled) {
          setAppointments(list);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load doctor queue.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadQueue();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleAdvanceStatus = async (appointmentNo, nextStatus) => {
    setError('');

    if (isDemoToken(token)) {
      const updated = appointments.map((appt) =>
        appt.appointmentNo === appointmentNo ? { ...appt, status: nextStatus } : appt
      );
      setAppointments(updated);
      saveDemoAppointments(updated);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/v1/appointments/${appointmentNo}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || `Status update failed (HTTP ${res.status})`);
      }

      setAppointments((prev) =>
        prev.map((appt) =>
          appt.appointmentNo === appointmentNo ? { ...appt, status: nextStatus } : appt
        )
      );
    } catch (err) {
      setError(err.message || 'Could not update status.');
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <h1>Doctor Panel</h1>
        <p className="subtitle">
          Welcome, {user?.name || 'Doctor'}. Move patients smoothly through consultation stages.
        </p>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="loading-state" role="status">
          Loading patient queue...
        </div>
      ) : appointments.length === 0 ? (
        <div className="card empty-state">
          <p>No appointments in your queue right now.</p>
        </div>
      ) : (
        <div className="card table-card">
          <table className="queue-table">
            <thead>
              <tr>
                <th>Appt #</th>
                <th>Patient</th>
                <th>Time</th>
                <th>Visit</th>
                <th>Fee</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((appt) => {
                const nextStatus = NEXT_STATUS[appt.status];
                return (
                  <tr key={appt._id || appt.appointmentNo}>
                    <td>{appt.appointmentNo}</td>
                    <td>{appt.patientName || appt.patientId?.name || 'Patient'}</td>
                    <td>{appt.timeSlot}</td>
                    <td className="capitalize">{appt.visitType}</td>
                    <td>₹{appt.fee}</td>
                    <td>
                      <span className={`status-text status-${appt.status}`}>{appt.status}</span>
                    </td>
                    <td>
                      {nextStatus ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleAdvanceStatus(appt.appointmentNo, nextStatus)}
                        >
                          Mark {nextStatus}
                        </button>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
