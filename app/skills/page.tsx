"use client";

import { useEffect, useState } from "react";

type Skill = {
  id: string;
  name: string;
  description: string;
  source: string;
};

const defaultSkills: Skill[] = [
  {
    id: "s1",
    name: "skill-creator",
    description: "Guide for creating effective skills and workflows.",
    source: "Local"
  },
  {
    id: "s2",
    name: "skill-installer",
    description: "Install curated skills or repo-based skills into Codex.",
    source: "Local"
  },
  {
    id: "s3",
    name: "convex-ops",
    description: "Placeholder for Convex operational automation steps.",
    source: "Placeholder"
  }
];

const storageKey = "openclaw.skills";

export default function SkillsPage() {
  const [skills, setSkills] = useState<Skill[]>(defaultSkills);

  useEffect(() => {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as Skill[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        setSkills(parsed);
      }
    } catch {
      // ignore invalid local storage payload
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(storageKey, JSON.stringify(skills));
  }, [skills]);

  function updateSkill(id: string, patch: Partial<Skill>) {
    setSkills((prev) => prev.map((skill) => (skill.id === id ? { ...skill, ...patch } : skill)));
  }

  function addSkill() {
    const id = crypto.randomUUID();
    setSkills((prev) => [
      ...prev,
      {
        id,
        name: "new-skill",
        description: "Add description",
        source: "Placeholder"
      }
    ]);
  }

  function removeSkill(id: string) {
    setSkills((prev) => prev.filter((skill) => skill.id !== id));
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Installed Skills</h1>
          <p className="text-sm text-slate-600">Static placeholder list with local editing support.</p>
        </div>
        <button className="bg-teal-700 text-white hover:bg-teal-800" type="button" onClick={addSkill}>
          Add Skill
        </button>
      </header>

      <div className="grid gap-3">
        {skills.map((skill) => (
          <article key={skill.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-2 flex justify-end">
              <button
                className="bg-rose-100 text-rose-700 hover:bg-rose-200"
                type="button"
                onClick={() => removeSkill(skill.id)}
              >
                Remove
              </button>
            </div>
            <div className="grid gap-2 md:grid-cols-2">
              <input
                value={skill.name}
                onChange={(e) => updateSkill(skill.id, { name: e.target.value })}
                placeholder="Skill name"
              />
              <input
                value={skill.source}
                onChange={(e) => updateSkill(skill.id, { source: e.target.value })}
                placeholder="Source"
              />
              <textarea
                className="md:col-span-2"
                rows={3}
                value={skill.description}
                onChange={(e) => updateSkill(skill.id, { description: e.target.value })}
                placeholder="Description"
              />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
