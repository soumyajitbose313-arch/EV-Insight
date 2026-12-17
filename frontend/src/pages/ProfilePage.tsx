import { PageHeader } from '@/components/layout/PageHeader';
import { ThemeControls } from '@/components/layout/ThemeSwitcher';
import { GlassCard } from '@/components/ui/GlassCard';
import { AvatarPicker } from '@/features/auth/ProfileMenu';
import { useAuth } from '@/features/auth/AuthProvider';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useTheme } from '@/hooks/useTheme';

export function ProfilePage() {
  useDocumentTitle('Profile', 'Theme and accent settings for EV Insight.');
  const { account } = useAuth();
  const { settings, resolvedMode, setMode, setAccent } = useTheme();

  return (
    <>
      <PageHeader title="Profile" eyebrow="Settings" />
      <div className="shell space-y-6 py-10">
        {account ? (
          <GlassCard className="max-w-xl space-y-3 p-6">
            <h2 className="text-xl">Account</h2>
            {account.display_name ? <p>{account.display_name}</p> : null}
            <p>{account.email}</p>
            {account.city ? <p>{account.city}</p> : null}
            <AvatarPicker />
          </GlassCard>
        ) : null}
        <GlassCard className="max-w-xl space-y-4 p-6">
          <h2 className="text-xl">Theme and accent</h2>
          <p className="text-sm text-muted">Theme preferences stay in this browser.</p>
          <ThemeControls
            settings={settings}
            resolvedMode={resolvedMode}
            onModeChange={setMode}
            onAccentChange={setAccent}
          />
        </GlassCard>
      </div>
    </>
  );
}
