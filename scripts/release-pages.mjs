import brand from "../src/brand.json" with { type: "json" };

const sections = (items) =>
  items
    .map(
      ([heading, content]) =>
        `<section><h2>${heading}</h2><p>${content}</p></section>`,
    )
    .join("");
const contact = `<a href="mailto:${brand.supportEmail}">${brand.supportEmail}</a> · <a href="${brand.origin}">${brand.name}</a>`;
const related =
  '<nav aria-label="Help and legal"><a href="/privacy/">Privacy Policy</a> · <a href="/terms/">Terms of Service</a> · <a href="/notices/">Third-party Notices</a> · <a href="/support/">Support</a></nav>';

export function releasePages(rawDate) {
  const date =
    rawDate === undefined ? brand.releaseEffectiveDate : rawDate.trim();
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  ) {
    throw new Error(
      "RELEASE_EFFECTIVE_DATE must be an approved date in YYYY-MM-DD format.",
    );
  }
  const displayDate = new Intl.DateTimeFormat("en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(date));
  const effective = `<p>Effective <time datetime="${date}">${displayDate}</time></p>`;
  return [
    [
      "/privacy/",
      "Privacy Policy",
      effective +
        sections([
          [
            "Our commitment to privacy",
            "MyNextSelf is designed to operate without mandatory accounts, centralized storage of your personal workspace or advertising trackers.",
          ],
          [
            "Information stored on your device",
            "Depending on the features you use, this browser can store your name, birth date, goals, sessions, routines, priorities, chapters, milestones, memories, countdown events and preferences in IndexedDB and localStorage. Normal workspace use does not transmit these records to a MyNextSelf application server.",
          ],
          [
            "Accounts and cloud storage",
            "You do not need an account. Automatic cloud synchronization and cloud backups are unavailable. Records in one browser do not automatically appear in another browser or device.",
          ],
          [
            "Website hosting and analytics",
            'Cloudflare is the designated provider for production website delivery and protection. Hosting and security providers can process IP addresses, browser information, requests and security events. Where enabled, Cloudflare Web Analytics measures site visits and page performance. MyNextSelf does not send workspace records or shared countdown contents as analytics events. MyNextSelf does not use advertising trackers or sell personal information. See <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare’s Privacy Policy</a>.',
          ],
          [
            "Browser storage and cookies",
            "Local browser storage preserves the workspace. MyNextSelf does not use advertising cookies or profiles. Hosting and security providers may use technologies needed to deliver and protect the website. Clearing browser storage can permanently remove your records.",
          ],
          [
            "Data export and backups",
            "Settings exports and restores your workspace. Downloaded backups contain readable JSON and are not encrypted by MyNextSelf. Store them securely and export before switching browsers, devices or website origins.",
          ],
          [
            "Sharing and exported content",
            "Review posters, cards and copied countdown links before sharing. They may contain information you choose to include. Recipients can keep or forward these copies.",
          ],
          [
            "Customer support",
            `When you email ${contact}, we receive your email address, message and any information you provide. We use these to respond, investigate issues and improve the service. We retain support correspondence for 12 months after resolving an inquiry, except when longer retention is reasonably necessary for legal, security or legitimate recordkeeping purposes. Avoid sending sensitive information or a complete workspace backup.`,
          ],
          [
            "Data security",
            "We take reasonable measures to protect website delivery. No delivery, storage or communication method guarantees absolute security. MyNextSelf does not encrypt local records, which someone with access to your device or browser profile may be able to read.",
          ],
          [
            "Privacy choices and rights",
            `You can edit, delete, export, restore or clear your records. Clearing the workspace does not delete downloaded files or recipient copies. Depending on applicable law, you may have additional rights over information processed by the operator. Contact ${contact} for requests.`,
          ],
          [
            "International users",
            "Hosting, security and email providers may process information outside your country of residence.",
          ],
          [
            "Age eligibility",
            `MyNextSelf is intended for adults aged 18 years or older. Report concerns about personal information received from a child at ${contact}.`,
          ],
          [
            "Policy changes and contact",
            `Updates will appear on this page with their effective date. Contact MyNextSelf, operated as a sole proprietorship, at ${contact}.`,
          ],
        ]) +
        related,
    ],
    [
      "/terms/",
      "Terms of Service",
      effective +
        sections([
          [
            "Acceptance and eligibility",
            "These terms govern use of MyNextSelf. You must be at least 18 years old to use the service.",
          ],
          [
            "Service and free access",
            "MyNextSelf provides personal organization, focus, reflection, goals, routines, visualization, countdowns and inspiration tools. Initial access is free and requires no account, subscription or payment. Any future paid services will be disclosed separately.",
          ],
          [
            "Acceptable use",
            "Do not use MyNextSelf for unlawful activity, impersonation, infringement, malicious code, interference or unauthorized access to systems or information.",
          ],
          [
            "Your information and backups",
            "You retain your rights to information you enter. Review information before exporting or sharing it. Cloud backups and sync are unavailable. Clearing storage, device failure, browser restrictions, storage limits, deletion and changes of browser or origin can remove access to your records. Export backups regularly.",
          ],
          [
            "Timers and notifications",
            "Timers are intended for ordinary personal planning. Background scheduling, device sleep, system settings and browser audio permissions can affect them. Do not rely on them for medical, emergency, industrial or other safety-critical timing.",
          ],
          [
            "Informational content",
            "MyNextSelf offers general information and inspiration, not medical, psychological, financial, legal or other professional advice. Life visualizations and projections are illustrative.",
          ],
          [
            "Intellectual property",
            "Rights in the application, brand and original material remain with their respective rights holders. Third-party terms appear in the notices. You may share content created using the export features subject to the rights of others.",
          ],
          [
            "Third-party services",
            "Hosting, security providers and linked resources may have separate terms and privacy practices.",
          ],
          [
            "Availability, warranties and liability",
            "The service may change, undergo maintenance or be unavailable. Results, uninterrupted access, and recovery of local records are not guaranteed. Nothing in these terms excludes mandatory consumer protections or liability that cannot lawfully be excluded.",
          ],
          [
            "Governing law",
            "The laws of Indiana, United States, govern these terms, subject to applicable mandatory consumer protections.",
          ],
          [
            "Changes and contact",
            `Updated terms will appear here. Contact MyNextSelf at ${contact}.`,
          ],
        ]) +
        related,
    ],
    [
      "/support/",
      "How can we help?",
      `<p>We’re here to help you make the most of MyNextSelf. Whether you’ve discovered an issue, have a suggestion or need help getting started, we’d love to hear from you.</p>
      <p><a class="action" href="mailto:${brand.supportEmail}">${brand.supportEmail}</a></p>` +
        sections([
          [
            "Is MyNextSelf free?",
            "Yes. The current release is free and has no advertising.",
          ],
          ["Do I need an account?", "No account or registration is required."],
          [
            "Where is my information stored?",
            "Your workspace stays in the browser you use.",
          ],
          [
            "Can I access it on another device?",
            "Yes, by exporting a backup and importing it in the other browser. There is no automatic sync.",
          ],
          [
            "How do I back up my information?",
            'Open <a href="/settings/">Settings</a> and choose Export backup. Save the file somewhere private.',
          ],
          [
            "What happens if I clear browser data?",
            "Clearing site data can permanently remove the workspace unless you have a backup.",
          ],
          [
            "Why isn’t my timer or sound working?",
            "Device sleep and browser policies can affect timers and audio. Keep the browser active when possible and use Restore audio when prompted.",
          ],
          [
            "How do I delete my information?",
            "Open Settings, choose Delete all local data, and confirm. Existing downloads and shared links remain separate.",
          ],
          [
            "Can I suggest a feature or report an issue?",
            `Email ${contact}. Include a short description, the affected feature, device and browser, and steps to reproduce it. A screenshot can help after you remove private information. Please avoid sending full workspace backups.`,
          ],
        ]) +
        related,
    ],
  ];
}
