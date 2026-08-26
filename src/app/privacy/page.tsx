import type { Metadata } from "next";
import { LegalDocument, LegalSection } from "@/components/legal-document";

export const metadata: Metadata = {
  title: "Privacy Policy — FreshBooked",
};

export default function PrivacyPage() {
  return (
    <LegalDocument title="Privacy Policy" lastUpdated="July 28, 2026">
      <LegalSection title="1. Overview">
        <p>
          FreshBooked (&quot;FreshBooked,&quot; &quot;we,&quot; &quot;us,&quot; or &quot;our&quot;)
          respects your privacy. This Privacy Policy explains how we collect, use, disclose, and
          protect information when you use our platform administration tools, websites, and related
          services (collectively, the &quot;Service&quot;).
        </p>
      </LegalSection>

      <LegalSection title="2. Information we collect">
        <p>We may collect the following types of information:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong className="font-medium text-zinc-900 dark:text-zinc-100">
              Account information:
            </strong>{" "}
            Email address and other details you provide when signing in or managing platform
            accounts.
          </li>
          <li>
            <strong className="font-medium text-zinc-900 dark:text-zinc-100">
              Authentication data:
            </strong>{" "}
            One-time login codes and session identifiers used to verify access.
          </li>
          <li>
            <strong className="font-medium text-zinc-900 dark:text-zinc-100">
              Business and configuration data:
            </strong>{" "}
            Shop names, domains, schedules, services, staff details, and settings you configure
            through the platform.
          </li>
          <li>
            <strong className="font-medium text-zinc-900 dark:text-zinc-100">
              Customer booking data:
            </strong>{" "}
            Appointment details, contact information, and related records created when end customers
            book with a business using FreshBooked.
          </li>
          <li>
            <strong className="font-medium text-zinc-900 dark:text-zinc-100">
              Payment information:
            </strong>{" "}
            Transaction metadata processed through payment partners such as Square. We do not store
            full payment card numbers on our servers.
          </li>
          <li>
            <strong className="font-medium text-zinc-900 dark:text-zinc-100">
              Technical data:
            </strong>{" "}
            IP address, browser type, device information, logs, and usage data generated when you
            interact with the Service.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. How we use information">
        <p>We use information to:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Provide, operate, and maintain the Service</li>
          <li>Authenticate platform administrators and send login codes by email</li>
          <li>Enable online booking, scheduling, notifications, and payments</li>
          <li>Support businesses in managing their accounts and storefronts</li>
          <li>Monitor performance, troubleshoot issues, and improve the Service</li>
          <li>Protect against fraud, abuse, and security incidents</li>
          <li>Comply with legal obligations</li>
        </ul>
      </LegalSection>

      <LegalSection title="4. How we share information">
        <p>We may share information with:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong className="font-medium text-zinc-900 dark:text-zinc-100">
              Service providers:
            </strong>{" "}
            Vendors that help us host, email, process payments, manage domains, and operate the
            Service (for example, cloud hosting, email delivery, and payment processors).
          </li>
          <li>
            <strong className="font-medium text-zinc-900 dark:text-zinc-100">
              Businesses on the platform:
            </strong>{" "}
            Customer booking information is shared with the relevant business that receives the
            appointment.
          </li>
          <li>
            <strong className="font-medium text-zinc-900 dark:text-zinc-100">
              Legal and safety:
            </strong>{" "}
            Authorities or other parties when required by law or to protect rights, safety, and
            security.
          </li>
          <li>
            <strong className="font-medium text-zinc-900 dark:text-zinc-100">
              Business transfers:
            </strong>{" "}
            Successors in connection with a merger, acquisition, or sale of assets, subject to this
            Privacy Policy.
          </li>
        </ul>
        <p>We do not sell personal information.</p>
      </LegalSection>

      <LegalSection title="5. Data retention">
        <p>
          We retain information for as long as needed to provide the Service, fulfill the purposes
          described in this policy, comply with legal obligations, resolve disputes, and enforce our
          agreements. Retention periods may vary depending on the type of data and how it is used.
        </p>
      </LegalSection>

      <LegalSection title="6. Security">
        <p>
          We use reasonable administrative, technical, and organizational measures designed to
          protect information. No method of transmission or storage is completely secure, and we
          cannot guarantee absolute security.
        </p>
      </LegalSection>

      <LegalSection title="7. Your choices and rights">
        <p>
          Depending on your location, you may have rights to access, correct, delete, or restrict
          certain processing of your personal information, or to object to processing. Platform
          administrators can contact us to request assistance with account-related data. End
          customers seeking to exercise rights related to a booking should contact the business they
          booked with, though we may assist where appropriate.
        </p>
      </LegalSection>

      <LegalSection title="8. Cookies and similar technologies">
        <p>
          We use cookies and similar technologies to maintain sessions, remember preferences, and
          understand how the Service is used. You can control cookies through your browser settings,
          though some features may not function properly if cookies are disabled.
        </p>
      </LegalSection>

      <LegalSection title="9. International users">
        <p>
          If you access the Service from outside the United States, your information may be
          processed in the United States or other countries where we or our service providers
          operate. Those countries may have different data protection laws than your jurisdiction.
        </p>
      </LegalSection>

      <LegalSection title="10. Children">
        <p>
          The Service is not directed to children under 13, and we do not knowingly collect
          personal information from children under 13. If you believe we have collected such
          information, please contact us so we can delete it.
        </p>
      </LegalSection>

      <LegalSection title="11. Changes to this policy">
        <p>
          We may update this Privacy Policy from time to time. If we make material changes, we will
          post the updated policy and revise the &quot;Last updated&quot; date above. Continued use
          of the Service after changes become effective constitutes acceptance of the revised
          policy.
        </p>
      </LegalSection>

      <LegalSection title="12. Contact">
        <p>
          Privacy questions or requests may be sent to{" "}
          <a
            href="mailto:privacy@freshbooked.com"
            className="underline hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            privacy@freshbooked.com
          </a>
          .
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
