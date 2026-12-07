// src/hooks/useDoctors.js
// Use in Doctors.jsx and AdminDashboard.jsx

import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { seeded, record } from '../lib/pageData';


/* ─────────────────────────────────────────────────────────────
   useDoctors
   Replaces hardcoded doctorsData in Doctors.jsx and AdminDashboard.jsx

   const { doctors, loading } = useDoctors();
───────────────────────────────────────────────────────────── */
export const useDoctors = () => {
  const [doctors, setDoctors] = useState(() => seeded('doctors') ?? []);
  const [loading, setLoading] = useState(() => seeded('doctors') === undefined);

  useEffect(() => {
    const fetch = async () => {
      const { data, error } = await supabase
        .from('doctors')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true });

      if (!error) { setDoctors(data); record('doctors', data); }
      setLoading(false);
    };
    fetch();
  }, []);

  return { doctors, loading };
};


/* ─────────────────────────────────────────────────────────────
   useAdminDoctors
   For AdminDashboard — full CRUD

   const { doctors, loading, addDoctor, updateDoctor, deleteDoctor } = useAdminDoctors();
───────────────────────────────────────────────────────────── */
export const useAdminDoctors = () => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase.from('doctors').select('*').order('display_order', { ascending: true });
      if (data) setDoctors(data);
      setLoading(false);
    };
    fetch();
  }, []);

  const addDoctor = async (doctor) => {
    const { data, error } = await supabase.from('doctors').insert([doctor]).select().single();
    if (!error) setDoctors(prev => [...prev, data]);
    return { data, error };
  };

  const updateDoctor = async (id, updates) => {
    const { data, error } = await supabase.from('doctors').update(updates).eq('id', id).select().single();
    if (!error) setDoctors(prev => prev.map(d => d.id === id ? data : d));
    return { data, error };
  };

  const toggleActive = async (id, is_active) => {
    return updateDoctor(id, { is_active });
  };

  const deleteDoctor = async (id) => {
    const { error } = await supabase.from('doctors').delete().eq('id', id);
    if (!error) setDoctors(prev => prev.filter(d => d.id !== id));
    return { error };
  };

  // Link a doctor row to a Supabase auth user_id
  // Admin only (enforced in the database): link a doctor profile to the login
  // with this e-mail and give that login the 'doctor' role.
  // See supabase/migrations/20261202_whatsapp_hardening.sql → admin_link_doctor.
  const linkDoctorByEmail = async (doctorId, email) => {
    const { data, error } = await supabase.rpc('admin_link_doctor', { p_doctor_id: doctorId, p_email: email });
    const linked = Array.isArray(data) ? data[0] : data;
    if (!error && linked) {
      setDoctors(prev => prev.map(d => (d.id === doctorId ? { ...d, user_id: linked.user_id } : d)));
    }
    return { data: linked, error };
  };

  const unlinkDoctor = async (doctorId) => {
    const { error } = await supabase.rpc('admin_unlink_doctor', { p_doctor_id: doctorId });
    if (!error) setDoctors(prev => prev.map(d => (d.id === doctorId ? { ...d, user_id: null } : d)));
    return { error };
  };

  return { doctors, loading, addDoctor, updateDoctor, toggleActive, deleteDoctor, linkDoctorByEmail, unlinkDoctor };
};
