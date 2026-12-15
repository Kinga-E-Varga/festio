import { notFound } from "next/navigation";
import type { SimpleTemplateModule, TemplateModule } from "@/types/invitation";
import type { ModularTemplate, ModularTemplateModule } from "@/types/modular";
import type { PackageId } from "@/types/dashboard";

/**
 * Templates are found by folder name: `src/templates/simple/<id>/index` or
 * `src/templates/modular/<id>/index`. Adding a template is adding that one
 * folder — nothing in here changes, and nothing registers it. An id is
 * unique across both folders.
 */
export async function loadTemplate(id: string): Promise<TemplateModule | null> {
  return (await loadSimpleTemplate(id)) ?? (await loadModularTemplate(id));
}

/**
 * A simple template, or null. For the page that only knows how to draw a
 * card — the print page — a modular template reads as not found until it
 * learns sections.
 */
export async function loadSimpleTemplate(
  id: string,
): Promise<SimpleTemplateModule | null> {
  try {
    return (await import(`./simple/${id}`)) as SimpleTemplateModule;
  } catch {
    return null;
  }
}

/**
 * An event's template, by the loader the page draws (`loadSimpleTemplate`
 * or `loadTemplate`), or the 404 page: for an event with no design yet and
 * for a template the loader doesn't find.
 */
export async function loadEventTemplate<T>(
  event: { templateId?: string },
  load: (id: string) => Promise<T | null>,
): Promise<T> {
  if (!event.templateId) notFound();
  return (await load(event.templateId)) ?? notFound();
}

async function loadModularTemplate(id: string): Promise<TemplateModule | null> {
  try {
    return (await import(`./modular/${id}`)) as TemplateModule;
  } catch {
    return null;
  }
}

/*
 * Every modular template, found the same way as by id: a folder under
 * `modular/`, listed at build time by Turbopack's glob — nothing registers it.
 */
const MODULAR = import.meta.glob("./modular/*/index.ts", { eager: true });

/* Every simple template, the same way: a folder under `simple/`. */
const SIMPLE = import.meta.glob("./simple/*/index.tsx", { eager: true });

/** Every simple template (its file's exports: the template and its card), by name. */
export function simpleTemplates(): SimpleTemplateModule[] {
  return Object.values(SIMPLE)
    .map((module) => module as SimpleTemplateModule)
    .sort((a, b) => a.template.name.localeCompare(b.template.name));
}

/** Every modular template, by name. */
export function modularTemplates(): ModularTemplate[] {
  return Object.values(MODULAR)
    .map((module) => (module as ModularTemplateModule).template)
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Every template's package by id: what the cart prices it from. */
export function templatePackages(): Record<string, PackageId> {
  return Object.fromEntries(
    [
      ...simpleTemplates().map(({ template }) => template),
      ...modularTemplates(),
    ].map((template) => [template.id, template.package]),
  );
}
