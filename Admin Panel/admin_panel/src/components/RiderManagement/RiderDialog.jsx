import { useState, useEffect } from 'react';
import { Alert, Dialog, DialogTitle, DialogContent, DialogActions, Button, MenuItem, TextField } from '@mui/material';
import api, { endpoints } from '../../config/api';

const VEHICLE_TYPES = ['bicycle', 'motorcycle', 'car', 'scooter'];
const STATUSES = ['available', 'busy', 'offline'];
const EMPTY = { name: '', email: '', password: '', phone_number: '', vehicle_type: 'motorcycle', status: 'available', location: '' };

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

function RiderDialog({ open, onClose, dialogType, rider, onRiderUpdated }) {
  const [form, setForm] = useState(EMPTY);
  const [createdId, setCreatedId] = useState(null); // Account exists but its details still need saving
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setCreatedId(null);
    setForm(rider
      ? { ...EMPTY, vehicle_type: rider.vehicle_type || '', status: rider.status, location: rider.location || '' }
      : EMPTY);
  }, [open, rider]);

  const isNew = dialogType === 'create';

  const handleSave = async () => {
    setError('');
    try {
      let riderId = rider?.rider_id ?? createdId;
      if (!riderId) {
        const { name, email, password, phone_number } = form;
        const response = await api.post(endpoints.auth.register, { name, email, password, phone_number, role: 'rider' });
        riderId = response.data.data.user_id;
        setCreatedId(riderId);
      }
      const { vehicle_type, status, location } = form;
      const response = await api.put(endpoints.riders.update(riderId), { vehicle_type, status, location });
      onRiderUpdated(response.data);
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error?.message || 'Failed to save the rider.');
    }
  };

  const field = (name, label, props) => (
    <TextField
      margin="dense"
      fullWidth
      label={label}
      name={name}
      value={form[name]}
      onChange={(e) => setForm({ ...form, [name]: e.target.value })}
      {...props}
    />
  );
  const options = (values) => values.map((value) => <MenuItem key={value} value={value}>{capitalize(value)}</MenuItem>);

  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle>{isNew ? 'Register New Rider' : 'Edit Rider'}</DialogTitle>
      <DialogContent>
        {error && <Alert severity="error">{error}</Alert>}
        {isNew && (
          <>
            {field('name', 'Full Name', { disabled: Boolean(createdId) })}
            {field('email', 'Email', { type: 'email', disabled: Boolean(createdId) })}
            {field('password', 'Password', { type: 'password', autoComplete: 'new-password', disabled: Boolean(createdId) })}
            {field('phone_number', 'Phone Number', { disabled: Boolean(createdId) })}
          </>
        )}
        {field('vehicle_type', 'Vehicle Type', { select: true, children: options(VEHICLE_TYPES) })}
        {field('status', 'Status', { select: true, children: options(STATUSES) })}
        {field('location', 'Location')}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} color="inherit">Cancel</Button>
        <Button onClick={handleSave} color="primary">{isNew ? 'Register' : 'Save'}</Button>
      </DialogActions>
    </Dialog>
  );
}

export default RiderDialog;
