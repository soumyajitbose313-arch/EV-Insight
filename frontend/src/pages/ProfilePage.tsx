import { PageHeader } from '@/components/layout/PageHeader';
import { ThemeControls } from '@/components/layout/ThemeSwitcher';
import { GlassCard } from '@/components/ui/GlassCard';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useTheme } from '@/hooks/useTheme';

/** Theme and accent only. No personal fields: there are no accounts yet. */
export function ProfilePage() {
  useDocumentTitle('Profile', 'Theme and accent settings for EV Insight.');
  const { settings, resolvedMode, setMode, setAccent } = useTheme();

  return (
    <>
      <PageHeader title="Profile" eyebrow="Settings" />
      <div className="shell space-y-6 py-10">
        <p className="max-w-2xl rounded-xl border border-accent bg-accent-soft p-4 font-bold">
          Accounts are not connected yet, so no profile information is stored.
        </p>
        <GlassCard className="max-w-xl space-y-4 p-6">
          <h2 className="text-xl">Theme and accent</h2>
          <p className="text-sm text-muted">
            Saved in this browser so it carries over between pages. Nothing else is stored.
          </p>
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
