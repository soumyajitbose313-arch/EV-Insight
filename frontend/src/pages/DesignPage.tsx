import { useId } from 'react';

import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { ThemeControls } from '@/components/layout/ThemeSwitcher';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { ACCENT_NAMES, type AccentName, type ResolvedMode } from '@/lib/theme';

const resolvedModes: readonly ResolvedMode[] = ['carbon', 'dark', 'light'];
// The panel switchers are samples: each shows its own combination selected.
const ignore = () => {};

function Sample({ mode, accent }: { mode: ResolvedMode; accent: AccentName }) {
  const id = useId();

  return (
    <section
      aria-labelledby={`${id}-title`}
      data-theme={mode}
      data-accent={accent}
      className="space-y-5 rounded-3xl border border-border bg-bg p-5 text-text"
    >
      <div className="texture edge-glow space-y-2 rounded-xl border p-5">
        <p className="eyebrow">Eyebrow label</p>
        <h2 id={`${id}-title`} className="text-3xl">
          {mode} theme, {accent} accent
        </h2>
      </div>

      <ThemeControls
        settings={{ mode, accent }}
        resolvedMode={mode}
        onModeChange={ignore}
        onAccentChange={ignore}
      />

      <div className="flex flex-wrap gap-4">
        <Button>Solid button</Button>
        <Button variant="outline">Outlined button</Button>
        <Button disabled>Disabled button</Button>
      </div>
      <div className="rounded-xl bg-accent p-5">
        <Button variant="invert">Button on accent</Button>
      </div>

      <Card lift className="space-y-4 p-5">
        <h3 className="text-xl">Card</h3>
        <p>
          Body text with a{' '}
          <a className="link" href={`#${id}-title`}>
            link
          </a>
          . <span className="font-mono">Monospace text.</span>
        </p>
        <p className="text-sm text-muted">Muted text.</p>
        <p className="rounded-lg bg-accent-soft p-2">Text on the soft accent.</p>

        <div>
          <label htmlFor={`${id}-field`} className="block font-bold">
            Field label
          </label>
          <input id={`${id}-field`} aria-describedby={`${id}-help`} className="mt-1 w-full" />
          <p id={`${id}-help`} className="mt-1 text-sm text-muted">
            Helper text.
          </p>
        </div>

        <div>
          <label htmlFor={`${id}-invalid`} className="block font-bold">
            Field with an error
          </label>
          <input
            id={`${id}-invalid`}
            aria-invalid="true"
            aria-describedby={`${id}-error`}
            className="mt-1 w-full"
          />
          <p id={`${id}-error`} className="mt-1 text-sm font-bold">
            <span aria-hidden="true">✕ </span>Error: message.
          </p>
        </div>

        <label className="block font-bold">
          Select
          <select className="mt-1 block w-full font-normal">
            <option>Option</option>
          </select>
        </label>
      </Card>

      <div className="rounded-lg border border-l-4 border-border border-l-text bg-surface-raised p-4">
        <p>
          <span aria-hidden="true">⚠ </span>
          <strong>Warning:</strong> message.
        </p>
      </div>

      <div className="card p-5">
        <table className="w-full text-left text-sm">
          <caption className="mb-2 text-left text-muted">Table caption</caption>
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="py-2">
                Column A
              </th>
              <th scope="col" className="py-2">
                Column B
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="py-2">Cell</td>
              <td className="py-2">Cell</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Development-only reference for UI parts in every theme. It shows no data. */
export function DesignPage() {
  useDocumentTitle('Design');

  return (
    <>
      <PageHeader
        title="Design"
        eyebrow="Development only"
        description="UI parts in every theme and accent, with no data."
      />
      <PageContainer>
        <div className="grid gap-6 lg:grid-cols-2">
          {resolvedModes.map((mode) =>
            ACCENT_NAMES.map((accent) => (
              <Sample key={`${mode}-${accent}`} mode={mode} accent={accent} />
            )),
          )}
        </div>
      </PageContainer>
    </>
  );
}
