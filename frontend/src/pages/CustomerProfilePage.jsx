import { useState, useEffect } from 'react';
import { Save, KeyRound, Award } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { apiService, formatCurrency, getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/UI';

export default function CustomerProfilePage() {
  const { updateUserLocal } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '' });

  useEffect(() => {
    apiService
      .getCustomerProfile()
      .then((res) => setProfile(res.data))
      .catch(() => toast.error('Could not load profile.'))
      .finally(() => setLoading(false));
  }, [toast]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await apiService.updateCustomerProfile({
        full_name: profile.full_name,
        phone: profile.phone,
        date_of_birth: profile.date_of_birth || null,
        gender: profile.gender,
        address: profile.address,
        skin_type: profile.skin_type,
        hair_type: profile.hair_type,
        preferences: profile.preferences,
      });
      setProfile(data);
      updateUserLocal({ full_name: data.full_name, phone: data.phone });
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handlePwChange = async (e) => {
    e.preventDefault();
    try {
      await apiService.changePassword(pwForm);
      toast.success('Password updated!');
      setPwForm({ current_password: '', new_password: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading || !profile) {
    return (
      <DashboardLayout title="My Profile">
        <LoadingSpinner />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="My Profile" subtitle="Keep your beauty preferences and contact details up to date.">
      <div className="grid gap-7 lg:grid-cols-12">
        <div className="lg:col-span-8 luxury-card p-6 sm:p-8">
          <h2 className="font-serif text-2xl font-medium text-espresso-900 mb-5">Personal &amp; Beauty Profile</h2>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="luxury-label">Full Name</label>
                <input
                  className="luxury-input"
                  value={profile.full_name || ''}
                  onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                />
              </div>
              <div>
                <label className="luxury-label">Email (Read Only)</label>
                <input className="luxury-input bg-cream-200/60" value={profile.email} disabled />
              </div>
              <div>
                <label className="luxury-label">Phone</label>
                <input
                  className="luxury-input"
                  value={profile.phone || ''}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                />
              </div>
              <div>
                <label className="luxury-label">Date of Birth</label>
                <input
                  type="date"
                  className="luxury-input"
                  value={profile.date_of_birth || ''}
                  onChange={(e) => setProfile({ ...profile, date_of_birth: e.target.value })}
                />
              </div>
              <div>
                <label className="luxury-label">Skin Type</label>
                <input
                  className="luxury-input"
                  placeholder="Normal / Dry / Sensitive / Combination"
                  value={profile.skin_type || ''}
                  onChange={(e) => setProfile({ ...profile, skin_type: e.target.value })}
                />
              </div>
              <div>
                <label className="luxury-label">Hair Type</label>
                <input
                  className="luxury-input"
                  placeholder="Straight / Wavy / Curly / Color-treated"
                  value={profile.hair_type || ''}
                  onChange={(e) => setProfile({ ...profile, hair_type: e.target.value })}
                />
              </div>
            </div>
            <div>
              <label className="luxury-label">Address</label>
              <input
                className="luxury-input"
                value={profile.address || ''}
                onChange={(e) => setProfile({ ...profile, address: e.target.value })}
              />
            </div>
            <div>
              <label className="luxury-label">Service Preferences / Allergies</label>
              <textarea
                rows={3}
                className="luxury-input resize-none"
                value={profile.preferences || ''}
                onChange={(e) => setProfile({ ...profile, preferences: e.target.value })}
              />
            </div>
            <button type="submit" disabled={saving} className="btn-primary">
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="luxury-card p-6 bg-espresso-900 text-cream-50">
            <Award className="h-7 w-7 text-champagne-400 mb-3" />
            <p className="text-xs uppercase tracking-[0.16em] text-cream-300">Member Tier</p>
            <h3 className="font-serif text-3xl mt-1">Rose Gold Member</h3>
            <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-white/10 p-3">
                <p className="text-cream-300 text-[11px]">Loyalty Points</p>
                <p className="font-serif text-2xl font-semibold">{profile.loyalty_points}</p>
              </div>
              <div className="rounded-xl bg-white/10 p-3">
                <p className="text-cream-300 text-[11px]">Total Spent</p>
                <p className="font-serif text-2xl font-semibold">{formatCurrency(profile.total_spent)}</p>
              </div>
            </div>
          </div>

          <div className="luxury-card p-6">
            <h3 className="font-serif text-2xl text-espresso-900 flex items-center gap-2 mb-4">
              <KeyRound className="h-4 w-4 text-rosegold-500" />
              Change Password
            </h3>
            <form onSubmit={handlePwChange} className="space-y-3.5">
              <div>
                <label className="luxury-label">Current Password</label>
                <input
                  type="password"
                  required
                  className="luxury-input"
                  value={pwForm.current_password}
                  onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
                />
              </div>
              <div>
                <label className="luxury-label">New Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  className="luxury-input"
                  value={pwForm.new_password}
                  onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
                />
              </div>
              <button type="submit" className="btn-secondary w-full text-xs">Update Password</button>
            </form>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
