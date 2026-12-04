import {describe, it, expect} from 'vitest';
import {provenance, twinZones, twinPhases, zonesInPhase, twinLayout, zoneParticipation, twinLinks} from '../src/worlds/black-mountain/bmr-twin';
import {validateDraft} from '../src/builder/world-builder';

describe('Black Mountain Ranch conceptual twin', () => {
  it('is labelled as a concept, not a surveyed or acquired site', () => {
    expect(provenance.status).toBe('concept_proposed_not_acquired');
    expect(provenance.worldStatus).toMatch(/not_georeferenced/);
    expect(provenance.coordinateSystem).toMatch(/not geographic/);
    expect(provenance.disclaimer).toMatch(/not a surveyed/);
    expect(provenance.dataLayersRequired.length).toBeGreaterThan(0);
  });

  it('maps eight programme zones across three phases to catalog missions', () => {
    expect(twinZones).toHaveLength(8);
    expect(twinPhases.map((p) => p.number)).toEqual([1, 2, 3]);
    expect(zonesInPhase(1).length).toBeGreaterThan(0);
    for (const z of twinZones) {
      expect(z.missions.length).toBeGreaterThan(0);
      for (const m of z.missions) {
        expect(m.status).toBe('draft in catalog v3');
        expect(m.onSite).toBe('blocked_no_permission');
      }
    }
  });

  it('allows learning and remote missions but never on-site access', () => {
    for (const z of twinZones) {
      const p = zoneParticipation(z);
      expect(p.learnVirtually).toBe(true);
      expect(p.onSiteAllowed).toBe(false);
      expect(p.notice).toMatch(/not permitted/);
      expect(p.remoteMissions.every((m) => m.remote)).toBe(true);
    }
    expect(twinZones.some((z) => zoneParticipation(z).remoteMissions.length > 0)).toBe(true);
  });

  it('opens an editable concept layout and links to existing routes', () => {
    const layout = twinLayout();
    expect(validateDraft(layout)).toBe(true);
    expect(layout.status).toBe('concept_only');
    expect(twinLinks.edit).toBe('/builder?template=black-mountain');
    expect(twinLinks.walk).toBe('/worlds/black-mountain');
  });
});
