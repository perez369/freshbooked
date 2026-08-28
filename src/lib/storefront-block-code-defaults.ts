import type { BlockSchema } from "@/lib/storefront-block-schema";
import { formatSchemaJson } from "@/lib/storefront-block-schema";

export const LAYOUT_BLOCK_HANDLE = "layout";

export type DefaultBlockCode = {
  handle: string;
  title: string;
  system: boolean;
  liquid: string;
  schema: BlockSchema;
  css?: string;
};

export const DEFAULT_BLOCK_CODES: DefaultBlockCode[] = [
  {
    handle: LAYOUT_BLOCK_HANDLE,
    title: "Theme layout",
    system: true,
    liquid: `<div class="sf-page sf-layout" style="--sf-layout-header-padding: {{ section.settings.header_padding }}px; --sf-layout-max-width: {{ section.settings.content_max_width }};">
  {{ stylesheets }}
  {% if section.settings.show_header %}
  <header class="sf-layout-header">
    <div class="sf-layout-header-inner {% if section.settings.constrain_header %}is-constrained{% endif %}">
      <a href="/" class="sf-layout-brand">
        {% if theme.logo_url %}
          <img src="{{ theme.logo_url | asset_url }}" alt="{{ shop.name }}" class="sf-layout-logo" />
        {% else %}
          {{ shop.name }}
        {% endif %}
      </a>
      <nav aria-label="Main">
        <ul class="sf-layout-nav-list">
          {% for link in menus.main %}
            <li class="sf-nav-item">
              <a href="{{ link.url }}" class="sf-nav-link"{% if link.open_in_new_tab %} target="_blank" rel="noopener noreferrer"{% endif %}>{{ link.label }}</a>
              {% if link.children.size > 0 %}
                <ul class="sf-nav-submenu">
                  {% for child in link.children %}
                    <li><a href="{{ child.url }}"{% if child.open_in_new_tab %} target="_blank" rel="noopener noreferrer"{% endif %}>{{ child.label }}</a></li>
                  {% endfor %}
                </ul>
              {% endif %}
            </li>
          {% endfor %}
        </ul>
      </nav>
      {% if customer.logged_in %}
        <a href="{{ customer.account_url }}" class="sf-layout-account-link">Account</a>
      {% else %}
        <a href="{{ customer.login_url }}" class="sf-layout-account-link">Sign in</a>
      {% endif %}
    </div>
  </header>
  {% endif %}

  <div class="sf-page-content">
    {{ content_for_index }}
  </div>

  {% if section.settings.show_footer %}
  <footer class="sf-layout-footer">
    <div class="sf-layout-footer-inner {% if section.settings.constrain_footer %}is-constrained{% endif %}">
      <nav aria-label="Footer">
        <ul class="sf-layout-footer-nav-list">
          {% for link in menus.footer %}
            <li><a href="{{ link.url }}" class="sf-layout-footer-link"{% if link.open_in_new_tab %} target="_blank" rel="noopener noreferrer"{% endif %}>{{ link.label }}</a></li>
          {% endfor %}
        </ul>
      </nav>
      <p class="sf-layout-footer-copy">&copy; {{ shop.name }}</p>
    </div>
  </footer>
  {% endif %}
</div>
`,
    css: `.sf-page { min-height: 100vh; width: 100%; background: var(--sf-bg); color: var(--sf-text); font-family: var(--sf-body-font); }
.sf-layout-header { width: 100%; border-bottom: 1px solid var(--sf-border); }
.sf-layout-header-inner { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: var(--sf-layout-header-padding, 16px) 1.25rem; }
.sf-layout-header-inner.is-constrained { max-width: var(--sf-layout-max-width, 72rem); margin: 0 auto; }
.sf-layout-brand { font-weight: 600; font-size: 1.125rem; text-decoration: none; color: inherit; display: flex; align-items: center; }
.sf-layout-logo { height: 2.25rem; max-width: 10rem; object-fit: contain; }
.sf-layout-nav-list { display: flex; flex-wrap: wrap; gap: 1rem; list-style: none; margin: 0; padding: 0; }
.sf-nav-item { position: relative; }
.sf-nav-link { text-decoration: none; color: inherit; font-size: 0.875rem; }
.sf-nav-submenu { display: none; position: absolute; left: 0; top: calc(100% + 0.25rem); min-width: 10rem; margin: 0; padding: 0.35rem 0; list-style: none; background: var(--sf-bg); border: 1px solid var(--sf-border); box-shadow: 0 8px 24px rgba(0,0,0,0.12); z-index: 50; }
.sf-nav-item:hover > .sf-nav-submenu, .sf-nav-item:focus-within > .sf-nav-submenu { display: block; }
.sf-nav-submenu a { display: block; padding: 0.45rem 0.85rem; text-decoration: none; color: inherit; white-space: nowrap; font-size: 0.875rem; }
.sf-nav-submenu a:hover { background: rgba(0, 0, 0, 0.04); }
.sf-layout-account-link { font-size: 0.875rem; color: inherit; text-decoration: none; }
.sf-page-content { width: 100%; }
.sf-layout-footer { width: 100%; margin-top: 3rem; border-top: 1px solid var(--sf-border); padding: 2rem 1.25rem; }
.sf-layout-footer-inner.is-constrained { max-width: var(--sf-layout-max-width, 72rem); margin: 0 auto; }
.sf-layout-footer-nav-list { display: flex; flex-wrap: wrap; gap: 1.25rem 1.5rem; list-style: none; margin: 0; padding: 0; }
.sf-layout-footer-link { font-size: 0.875rem; color: var(--sf-text-muted); text-decoration: none; }
.sf-layout-footer-copy { margin-top: 1rem; font-size: 0.75rem; color: var(--sf-text-muted); }`,
    schema: {
      name: "Theme layout",
      renderer: "liquid",
      settings: [
        { type: "header", content: "Chrome" },
        {
          type: "checkbox",
          id: "show_header",
          label: "Show header",
          default: true,
        },
        {
          type: "checkbox",
          id: "show_footer",
          label: "Show footer",
          default: true,
        },
        {
          type: "range",
          id: "header_padding",
          label: "Header vertical padding",
          min: 0,
          max: 64,
          step: 2,
          unit: "px",
          default: 16,
        },
        { type: "header", content: "Width" },
        {
          type: "paragraph",
          content:
            "The page itself is always full width. Optionally constrain only the header/footer inner content.",
        },
        {
          type: "checkbox",
          id: "constrain_header",
          label: "Constrain header content width",
          default: false,
        },
        {
          type: "checkbox",
          id: "constrain_footer",
          label: "Constrain footer content width",
          default: false,
        },
        {
          type: "text",
          id: "content_max_width",
          label: "Max width when constrained",
          default: "72rem",
          info: "e.g. 72rem, 1200px, 100%",
        },
      ],
    },
  },
  {
    handle: "hero",
    title: "Hero",
    system: true,
    liquid: `<section id="{{ section.anchor }}" class="sf-section" style="padding: {{ section.settings.padding }}px 0; text-align: {{ section.settings.text_align }};">
  {% if section.settings.image != blank %}
    <div style="margin-bottom: 1rem; overflow: hidden; border-radius: var(--sf-radius);">
      <img src="{{ section.settings.image | asset_url }}" alt="" style="width: 100%; max-height: 18rem; object-fit: cover;" />
    </div>
  {% endif %}
  <h1 class="sf-heading" style="font-size: 2rem; margin: 0;">{{ section.settings.headline }}</h1>
  {% if section.settings.subtext != blank %}
    <p class="sf-muted" style="margin-top: 0.5rem;">{{ section.settings.subtext }}</p>
  {% endif %}
  <div style="margin-top: 1rem; height: 4px; width: 4rem; border-radius: 999px; background: var(--sf-primary);"></div>
</section>
`,
    schema: {
      name: "Hero",
      renderer: "liquid",
      settings: [
        { type: "header", content: "Content" },
        {
          type: "text",
          id: "headline",
          label: "Headline",
          default: "Welcome",
        },
        {
          type: "textarea",
          id: "subtext",
          label: "Subtext",
          default: "Schedule your visit online.",
        },
        {
          type: "image_picker",
          id: "image",
          label: "Hero image",
        },
        { type: "header", content: "Layout" },
        {
          type: "select",
          id: "text_align",
          label: "Text alignment",
          default: "left",
          options: [
            { value: "left", label: "Left" },
            { value: "center", label: "Center" },
          ],
        },
        {
          type: "range",
          id: "padding",
          label: "Vertical padding",
          min: 0,
          max: 120,
          step: 4,
          unit: "px",
          default: 24,
        },
      ],
    },
  },
  {
    handle: "about",
    title: "About",
    system: true,
    liquid: `<section id="{{ section.anchor }}" class="sf-section">
  <div class="sf-card">
    <h2 class="sf-heading">{{ section.settings.heading }}</h2>
    <p class="sf-muted" style="margin-top: 0.5rem; white-space: pre-wrap;">{{ section.settings.body }}</p>
  </div>
</section>
`,
    schema: {
      name: "About",
      renderer: "liquid",
      settings: [
        { type: "text", id: "heading", label: "Heading", default: "About" },
        {
          type: "textarea",
          id: "body",
          label: "Body",
          default: "Tell visitors about your business.",
        },
      ],
    },
  },
  {
    handle: "contact",
    title: "Contact",
    system: true,
    liquid: `<section id="{{ section.anchor }}" class="sf-section">
  <div class="sf-card">
    <h2 class="sf-heading">{{ section.settings.heading }}</h2>
    <div class="sf-muted" style="margin-top: 0.5rem;">
      {% if section.settings.email != blank %}<p>Email: {{ section.settings.email }}</p>{% endif %}
      {% if section.settings.phone != blank %}<p>Phone: {{ section.settings.phone }}</p>{% endif %}
      {% if section.settings.address != blank %}<p>Address: {{ section.settings.address }}</p>{% endif %}
    </div>
  </div>
</section>
`,
    schema: {
      name: "Contact",
      renderer: "liquid",
      settings: [
        { type: "text", id: "heading", label: "Heading", default: "Contact" },
        { type: "text", id: "email", label: "Email", default: "" },
        { type: "text", id: "phone", label: "Phone", default: "" },
        { type: "textarea", id: "address", label: "Address", default: "" },
      ],
    },
  },
  {
    handle: "services",
    title: "Services",
    system: true,
    liquid: `<section id="{{ section.anchor }}" class="sf-section">
  <h2 class="sf-heading" style="margin-bottom: 1rem;">{{ section.settings.heading }}</h2>
  {% if services.size == 0 %}
    <p class="sf-muted">No services yet.</p>
  {% else %}
    <ul style="list-style: none; margin: 0; padding: 0; display: grid; gap: 0.75rem; grid-template-columns: {% if section.settings.layout == 'grid' %}repeat(auto-fit, minmax(14rem, 1fr)){% else %}1fr{% endif %};">
      {% for service in services %}
        <li class="sf-card">
          <strong>{{ service.name }}</strong>
          <div class="sf-muted" style="margin-top: 0.25rem; font-size: 0.875rem;">
            {{ service.price_cents | money }} · {{ service.duration_minutes }} min
          </div>
        </li>
      {% endfor %}
    </ul>
  {% endif %}
</section>
`,
    schema: {
      name: "Services",
      renderer: "liquid",
      settings: [
        { type: "text", id: "heading", label: "Heading", default: "Services" },
        {
          type: "select",
          id: "layout",
          label: "Layout",
          default: "list",
          options: [
            { value: "list", label: "List" },
            { value: "grid", label: "Grid" },
          ],
        },
      ],
    },
  },
  {
    handle: "staff",
    title: "Team",
    system: true,
    liquid: `<section id="{{ section.anchor }}" class="sf-section">
  <h2 class="sf-heading" style="margin-bottom: 1rem;">{{ section.settings.heading }}</h2>
  {% if staff.size == 0 %}
    <p class="sf-muted">No team members yet.</p>
  {% else %}
    <ul style="list-style: none; margin: 0; padding: 0; display: grid; gap: 0.75rem; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));">
      {% for member in staff %}
        <li class="sf-card" style="text-align: center;">
          <strong>{{ member.name }}</strong>
          {% if member.instagram != blank %}
            <div class="sf-muted" style="margin-top: 0.25rem; font-size: 0.75rem;">@{{ member.instagram }}</div>
          {% endif %}
        </li>
      {% endfor %}
    </ul>
  {% endif %}
</section>
`,
    schema: {
      name: "Team",
      renderer: "liquid",
      settings: [
        { type: "text", id: "heading", label: "Heading", default: "Our team" },
      ],
    },
  },
  {
    handle: "plans",
    title: "Membership plans",
    system: true,
    liquid: `<section id="{{ section.anchor }}" class="sf-section">
  <h2 class="sf-heading" style="margin-bottom: 1rem;">{{ section.settings.heading }}</h2>
  {% if plans.size == 0 %}
    <p class="sf-muted">No plans yet.</p>
  {% else %}
    <ul style="list-style: none; margin: 0; padding: 0; display: grid; gap: 0.75rem;">
      {% for plan in plans %}
        <li class="sf-card">
          <strong>{{ plan.name }}</strong>
          <div class="sf-muted" style="margin-top: 0.25rem;">{{ plan.price_cents | money }}/{{ plan.interval }}</div>
          {% if plan.description != blank %}
            <p class="sf-muted" style="margin-top: 0.5rem; font-size: 0.875rem;">{{ plan.description }}</p>
          {% endif %}
        </li>
      {% endfor %}
    </ul>
  {% endif %}
</section>
`,
    schema: {
      name: "Membership plans",
      renderer: "liquid",
      settings: [
        { type: "text", id: "heading", label: "Heading", default: "Memberships" },
      ],
    },
  },
  {
    handle: "booking",
    title: "Booking",
    system: true,
    liquid: `<!-- Interactive booking uses the app renderer. Schema settings still apply. -->
`,
    schema: {
      name: "Booking",
      renderer: "react",
      settings: [
        {
          type: "select",
          id: "bookingStyle",
          label: "Booking style",
          default: "form",
          options: [
            { value: "form", label: "All-in-one form" },
            { value: "wizard", label: "Step-by-step" },
          ],
        },
        {
          type: "paragraph",
          content: "Booking is an interactive app block. Liquid markup is not used for this section.",
        },
      ],
    },
  },
  {
    handle: "calendar_subscribe",
    title: "Calendar subscribe",
    system: true,
    liquid: `<!-- Interactive calendar subscribe uses the app renderer. -->
`,
    schema: {
      name: "Calendar subscribe",
      renderer: "react",
      settings: [
        {
          type: "text",
          id: "headline",
          label: "Headline",
          default: "Follow our calendar",
        },
        {
          type: "textarea",
          id: "body",
          label: "Body",
          default: "Add upcoming events to your calendar.",
        },
        {
          type: "paragraph",
          content: "This block uses the interactive app renderer for sign-in and subscribe flows.",
        },
      ],
    },
  },
  {
    handle: "rich-text",
    title: "Rich text",
    system: false,
    liquid: `<section id="{{ section.anchor }}" class="sf-section">
  <div class="sf-card" style="text-align: {{ section.settings.align }};">
    {% if section.settings.heading != blank %}
      <h2 class="sf-heading">{{ section.settings.heading }}</h2>
    {% endif %}
    <div class="sf-muted" style="margin-top: 0.5rem; white-space: pre-wrap;">{{ section.settings.body }}</div>
  </div>
</section>
`,
    schema: {
      name: "Rich text",
      renderer: "liquid",
      settings: [
        { type: "text", id: "heading", label: "Heading", default: "" },
        {
          type: "textarea",
          id: "body",
          label: "Body",
          default: "Write your content here.",
        },
        {
          type: "select",
          id: "align",
          label: "Alignment",
          default: "left",
          options: [
            { value: "left", label: "Left" },
            { value: "center", label: "Center" },
          ],
        },
      ],
    },
  },
];

export function defaultBlockCodeRows(shopId: string, shopThemeId: string) {
  return DEFAULT_BLOCK_CODES.map((block) => ({
    shopId,
    shopThemeId,
    handle: block.handle,
    title: block.title,
    system: block.system,
    liquidSource: block.liquid,
    schemaSource: formatSchemaJson(block.schema),
    cssSource: block.css ?? "",
  }));
}
