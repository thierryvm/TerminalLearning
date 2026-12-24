import { describe, it, expect } from 'vitest';
import {
  commandCatalogue,
  getCategoryById,
  getCommandById,
  getCommandsForEnvironment,
} from '../app/data/commandCatalogue';
import type { EnvironmentId } from '../app/types/curriculum';

describe('commandCatalogue', () => {
  describe('structure integrity', () => {
    it('should contain at least 8 categories', () => {
      expect(commandCatalogue.length).toBeGreaterThanOrEqual(8);
    });

    it('every category should have a unique id', () => {
      const ids = commandCatalogue.map((c) => c.id);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it('every category should have a valid level (1-5)', () => {
      for (const cat of commandCatalogue) {
        expect(cat.level).toBeGreaterThanOrEqual(1);
        expect(cat.level).toBeLessThanOrEqual(5);
      }
    });

    it('every category should have at least one command', () => {
      for (const cat of commandCatalogue) {
        expect(cat.commands.length).toBeGreaterThanOrEqual(1);
      }
    });

    it('every command should have a unique id across all categories', () => {
      const allIds: string[] = [];
      for (const cat of commandCatalogue) {
        for (const cmd of cat.commands) {
          allIds.push(cmd.id);
        }
      }
      expect(new Set(allIds).size).toBe(allIds.length);
    });

    it('every command should reference its parent category', () => {
      for (const cat of commandCatalogue) {
        for (const cmd of cat.commands) {
          expect(cmd.category).toBe(cat.id);
        }
      }
    });

    it('every command should have at least one compatible environment', () => {
      for (const cat of commandCatalogue) {
        for (const cmd of cat.commands) {
          expect(cmd.compatibility.length).toBeGreaterThanOrEqual(1);
        }
      }
    });

    it('every command should have a non-empty summary', () => {
      for (const cat of commandCatalogue) {
        for (const cmd of cat.commands) {
          expect(cmd.summary.length).toBeGreaterThan(0);
        }
      }
    });
  });

  describe('prerequisites consistency', () => {
    it('navigation should have no prerequisites', () => {
      const nav = getCategoryById('navigation');
      expect(nav?.prerequisites).toEqual([]);
    });

    it('level 2 categories should require at least one level 1 prerequisite', () => {
      const level2 = commandCatalogue.filter((c) => c.level === 2);
      for (const cat of level2) {
        expect(cat.prerequisites.length).toBeGreaterThanOrEqual(1);
      }
    });

    it('prerequisites should not self-reference', () => {
      for (const cat of commandCatalogue) {
        expect(cat.prerequisites).not.toContain(cat.id);
      }
    });

    it('no category should be its own prerequisite', () => {
      for (const cat of commandCatalogue) {
        expect(cat.prerequisites).not.toContain(cat.id);
      }
    });
  });

  describe('getCategoryById', () => {
    it('should return navigation category', () => {
      const nav = getCategoryById('navigation');
      expect(nav).toBeDefined();
      expect(nav?.label).toBe('Navigation');
    });

    it('should return undefined for unknown id', () => {
      expect(getCategoryById('nonexistent')).toBeUndefined();
    });
  });

  describe('getCommandById', () => {
    it('should find pwd command', () => {
      const pwd = getCommandById('pwd');
      expect(pwd).toBeDefined();
      expect(pwd?.name).toBe('pwd');
      expect(pwd?.category).toBe('navigation');
    });

    it('should find chmod command in permissions', () => {
      const chmod = getCommandById('chmod');
      expect(chmod).toBeDefined();
      expect(chmod?.category).toBe('permissions');
      expect(chmod?.level).toBe(2);
    });

    it('should return undefined for unknown command', () => {
      expect(getCommandById('nonexistent')).toBeUndefined();
    });
  });

  describe('getCommandsForEnvironment', () => {
    it('should return linux-compatible navigation commands', () => {
      const cmds = getCommandsForEnvironment('navigation', 'linux');
      expect(cmds.length).toBeGreaterThanOrEqual(3);
      const ids = cmds.map((c) => c.id);
      expect(ids).toContain('pwd');
      expect(ids).toContain('ls');
      expect(ids).toContain('cd');
    });

    it('should return windows-compatible commands', () => {
      const cmds = getCommandsForEnvironment('navigation', 'windows');
      expect(cmds.length).toBeGreaterThanOrEqual(2);
    });

    it('should return empty array for unknown category', () => {
      expect(getCommandsForEnvironment('nonexistent', 'linux')).toEqual([]);
    });
  });

  describe('multi-environment variants', () => {
    it('ls should have Windows variants', () => {
      const ls = getCommandById('ls');
      expect(ls?.variants.length).toBeGreaterThanOrEqual(1);
      const winVariants = ls?.variants.filter((v: { environment: string }) => v.environment === 'windows');
      expect(winVariants?.length).toBeGreaterThanOrEqual(1);
    });

    it('cd should have no variants (works everywhere)', () => {
      const cd = getCommandById('cd');
      expect(cd?.variants).toEqual([]);
    });

    it('touch should have a PowerShell variant', () => {
      const touch = getCommandById('touch');
      const psVariant = touch?.variants.find((v: { shell?: string }) => v.shell === 'PowerShell');
      expect(psVariant).toBeDefined();
      expect(psVariant?.command).toContain('New-Item');
    });

    it('all variants should reference valid environments', () => {
      const validEnvs: EnvironmentId[] = ['linux', 'macos', 'windows', 'wsl'];
      for (const cat of commandCatalogue) {
        for (const cmd of cat.commands) {
          for (const variant of cmd.variants) {
            expect(validEnvs).toContain(variant.environment);
          }
        }
      }
    });

    it('every variant environment must be within the command compatibility (no orphan variant)', () => {
      // A variant for an environment the command is not compatible with would
      // render a command line for an OS where the command is flagged unavailable.
      for (const cat of commandCatalogue) {
        for (const cmd of cat.commands) {
          for (const variant of cmd.variants) {
            // `wsl` variants are an allowed refinement of `linux` compatibility.
            const covered =
              cmd.compatibility.includes(variant.environment) ||
              (variant.environment === 'wsl' && cmd.compatibility.includes('linux'));
            expect(
              covered,
              `"${cmd.id}" has a "${variant.environment}" variant but compatibility is [${cmd.compatibility.join(', ')}]`,
            ).toBe(true);
          }
        }
      }
    });

    it('every command should have a non-empty syntax and at least one example', () => {
      for (const cat of commandCatalogue) {
        for (const cmd of cat.commands) {
          expect(cmd.syntax.trim().length, `"${cmd.id}" has empty/whitespace-only syntax`).toBeGreaterThan(0);
          expect(cmd.examples.length, `"${cmd.id}" has no example`).toBeGreaterThanOrEqual(1);
        }
      }
    });
  });

  describe('official documentation sources', () => {
    // ONLY official / canonical hosts are allowed — no third-party or community
    // mirrors. URLs verified live (HTTP 200) on 2026-05-31. If a new source is
    // needed, verify it then add its host here deliberately.
    const ALLOWED_DOC_HOSTS = new Set([
      'man7.org',
      'man.openbsd.org',
      'curl.se',
      'www.gnu.org',
      'manpages.debian.org',
      'learn.microsoft.com',
      'docs.brew.sh',
      'git-scm.com',
      'docs.python.org',
    ]);

    it('every official doc URL is https and points to an allow-listed official host', () => {
      for (const cat of commandCatalogue) {
        for (const cmd of cat.commands) {
          for (const doc of cmd.officialDocs ?? []) {
            const url = new URL(doc.url);
            expect(url.protocol, `"${cmd.id}" doc is not https: ${doc.url}`).toBe('https:');
            expect(
              ALLOWED_DOC_HOSTS.has(url.host),
              `"${cmd.id}" doc points to a non-official host "${url.host}" — only official sources allowed`,
            ).toBe(true);
          }
        }
      }
    });

    it('every official doc has a non-empty label', () => {
      for (const cat of commandCatalogue) {
        for (const cmd of cat.commands) {
          for (const doc of cmd.officialDocs ?? []) {
            expect(doc.label.trim().length, `"${cmd.id}" has a doc with empty label`).toBeGreaterThan(0);
          }
        }
      }
    });

    it('core level-1/2 commands expose at least one official source', () => {
      // Guard against silently shipping the feature half-populated for the
      // most-used commands. `open`/`pbcopy` are intentionally exempt (no clean
      // official online man-page host).
      const EXEMPT = new Set(['open', 'pbcopy_pbpaste']);
      for (const cat of commandCatalogue) {
        for (const cmd of cat.commands) {
          if (cmd.level <= 2 && !EXEMPT.has(cmd.id)) {
            expect(
              (cmd.officialDocs ?? []).length,
              `level-${cmd.level} command "${cmd.id}" has no official doc`,
            ).toBeGreaterThanOrEqual(1);
          }
        }
      }
    });
  });
});
