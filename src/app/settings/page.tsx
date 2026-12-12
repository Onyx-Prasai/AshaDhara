/**
 * src/app/settings/page.tsx
 *
 * Settings page for Accessibility preferences and demo setup check.
 */
"use client";

import { useState } from "react";
import { Heading, Card, Button, Select, Toggle } from "@/components/ui";
import { useA11ySettings, type A11ySettings } from "@/hooks/useA11ySettings";
import { useAnnounce } from "@/hooks/useAnnounce";

export default function SettingsPage() {
  const { settings, updateSettings } = useA11ySettings();
  const { announce } = useAnnounce();
  const [setupStatus, setSetupStatus] = useState("");

  async function handleRunSetup() {
    setSetupStatus("Checking database and demo data...");
    announce("Checking database and demo data...");
    try {
      const res = await fetch("/api/setup");
      const data = await res.json();
      if (res.ok && data.ok) {
        setSetupStatus("Database and demo data are ready.");
        announce("Database and demo data are ready.");
      } else {
        setSetupStatus(data.error || "Could not verify setup.");
        announce(data.error || "Could not verify setup.", "assertive");
      }
    } catch {
      setSetupStatus("Could not reach the server.");
      announce("Could not reach the server.", "assertive");
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <Heading as="h1" size="xl">
          Settings
        </Heading>
        <p className="text-muted mt-1">
          Personalize display, reading comfort, and interface language. Changes save automatically.
        </p>
      </div>

      <Card as="section" aria-labelledby="settings-display-heading" className="p-6 space-y-5">
        <Heading as="h2" size="md" id="settings-display-heading">
          Display &amp; Reading Preferences
        </Heading>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            id="settings-theme"
            label="Colour theme"
            value={settings.theme}
            onChange={(e) =>
              updateSettings({ theme: e.target.value as A11ySettings["theme"] })
            }
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="high-contrast">High contrast</option>
          </Select>

          <Select
            id="settings-fontsize"
            label="Text size"
            value={settings.fontSize}
            onChange={(e) =>
              updateSettings({ fontSize: e.target.value as A11ySettings["fontSize"] })
            }
          >
            <option value="sm">Small (14px)</option>
            <option value="md">Default (16px)</option>
            <option value="lg">Large (18px)</option>
            <option value="xl">Larger (20px)</option>
          </Select>

          <Select
            id="settings-spacing"
            label="Line spacing"
            value={settings.lineSpacing}
            onChange={(e) =>
              updateSettings({
                lineSpacing: e.target.value as A11ySettings["lineSpacing"],
              })
            }
          >
            <option value="normal">Normal</option>
            <option value="relaxed">Relaxed</option>
            <option value="loose">Loose</option>
          </Select>

          <Select
            id="settings-language"
            label="Interface language"
            value={settings.language}
            onChange={(e) =>
              updateSettings({
                language: e.target.value as A11ySettings["language"],
              })
            }
          >
            <option value="en">English</option>
            <option value="ne">नेपाली (Nepali)</option>
          </Select>
        </div>

        <div className="space-y-4 pt-2 border-t border-border-soft">
          <Toggle
            id="settings-dyslexic"
            label="Dyslexia-friendly font"
            description="Uses Atkinson Hyperlegible with wider letter spacing"
            checked={settings.dyslexicFont}
            onChange={(v) => updateSettings({ dyslexicFont: v })}
          />

          <Toggle
            id="settings-motion"
            label="Reduce motion"
            description="Disables animations and transitions"
            checked={settings.reducedMotion}
            onChange={(v) => updateSettings({ reducedMotion: v })}
          />
        </div>
      </Card>

      <Card as="section" aria-labelledby="settings-demo-heading" className="p-6 space-y-3">
        <Heading as="h2" size="md" id="settings-demo-heading">
          Demo Database Check
        </Heading>
        <p className="text-sm text-muted">
          Ensure the demo teacher, Grade 5 Science class, and 3 demo students (Aarav, Sita, Ramesh)
          are ready in MySQL.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="secondary" onClick={handleRunSetup}>
            Verify / seed demo database
          </Button>
          {setupStatus && (
            <span className="text-sm font-medium text-foreground" role="status">
              {setupStatus}
            </span>
          )}
        </div>
      </Card>
    </div>
  );
}
