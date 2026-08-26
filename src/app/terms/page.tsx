import type { Metadata } from "next";
import { LegalDocument, LegalSection } from "@/components/legal-document";

export const metadata: Metadata = {
  title: "Terms of Service — FreshBooked",
};

export default function TermsPage() {
  return (
    <LegalDocument title="Terms of Service" lastUpdated="July 28, 2026">
      <LegalSection title="1. Agreement">
        <p>
          These Terms of Service (&quot;Terms&quot;) govern your access to and use of FreshBooked
          (&quot;FreshBooked,&quot; &quot;we,&quot; &quot;us,&quot; or &quot;our&quot;), including
          our website, platform administration tools, and related services (collectively, the
          &quot;Service&quot;). By accessing or using the Service, you agree to these Terms. If you
          do not agree, do not use the Service.
        </p>
      </LegalSection>

      <LegalSection title="2. The Service">
        <p>
          FreshBooked provides online scheduling and booking software for barber shops, salons, and
          similar businesses. Platform administrators may create and manage business accounts,
          configure domains, and oversee platform settings. Each business may offer its own public
          booking experience to its customers.
        </p>
      </LegalSection>

      <LegalSection title="3. Eligibility and accounts">
        <p>
          Platform access is limited to authorized administrators whose email addresses have been
          approved by FreshBooked. You are responsible for maintaining the confidentiality of your
          login credentials and for all activity under your account. You must provide accurate
          information and notify us promptly of any unauthorized use.
        </p>
      </LegalSection>

      <LegalSection title="4. Acceptable use">
        <p>You agree not to:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Use the Service for unlawful, fraudulent, or abusive purposes</li>
          <li>Attempt to gain unauthorized access to the Service or related systems</li>
          <li>Interfere with or disrupt the integrity or performance of the Service</li>
          <li>Reverse engineer or copy the Service except as permitted by law</li>
          <li>Use the Service to send spam or unsolicited communications</li>
        </ul>
      </LegalSection>

      <LegalSection title="5. Business accounts and customer data">
        <p>
          When you create or manage business accounts on the platform, you are responsible for
          ensuring that each business complies with applicable laws, including those relating to
          customer bookings, payments, cancellations, and privacy. FreshBooked processes data on
          behalf of businesses as described in our Privacy Policy.
        </p>
      </LegalSection>

      <LegalSection title="6. Payments">
        <p>
          Where payment processing is enabled, transactions may be handled through third-party
          providers such as Square. Payment terms, fees, refunds, and chargebacks may be subject to
          the policies of those providers and of the individual business. FreshBooked may collect a
          platform fee on certain transactions as disclosed in the platform administration
          interface.
        </p>
      </LegalSection>

      <LegalSection title="7. Intellectual property">
        <p>
          FreshBooked and its licensors retain all rights in the Service, including software,
          branding, and documentation. You receive a limited, non-exclusive, non-transferable right
          to access and use the Service for its intended purpose while your access remains
          authorized.
        </p>
      </LegalSection>

      <LegalSection title="8. Third-party services">
        <p>
          The Service may integrate with or link to third-party services, including email delivery,
          hosting, domain, analytics, and payment providers. Your use of those services is subject
          to their own terms and policies. We are not responsible for third-party services.
        </p>
      </LegalSection>

      <LegalSection title="9. Disclaimers">
        <p>
          THE SERVICE IS PROVIDED &quot;AS IS&quot; AND &quot;AS AVAILABLE.&quot; TO THE MAXIMUM
          EXTENT PERMITTED BY LAW, FRESHBOOKED DISCLAIMS ALL WARRANTIES, EXPRESS OR IMPLIED,
          INCLUDING WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND
          NON-INFRINGEMENT. WE DO NOT GUARANTEE THAT THE SERVICE WILL BE UNINTERRUPTED, ERROR-FREE,
          OR SECURE.
        </p>
      </LegalSection>

      <LegalSection title="10. Limitation of liability">
        <p>
          TO THE MAXIMUM EXTENT PERMITTED BY LAW, FRESHBOOKED AND ITS AFFILIATES, OFFICERS,
          EMPLOYEES, AND AGENTS WILL NOT BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL,
          CONSEQUENTIAL, OR PUNITIVE DAMAGES, OR ANY LOSS OF PROFITS, DATA, OR GOODWILL, ARISING
          FROM YOUR USE OF THE SERVICE. OUR TOTAL LIABILITY FOR ANY CLAIM RELATING TO THE SERVICE
          WILL NOT EXCEED THE GREATER OF ONE HUNDRED U.S. DOLLARS (US$100) OR THE AMOUNT YOU PAID
          US FOR THE SERVICE IN THE TWELVE MONTHS BEFORE THE CLAIM.
        </p>
      </LegalSection>

      <LegalSection title="11. Suspension and termination">
        <p>
          We may suspend or terminate access to the Service at any time if we reasonably believe
          you have violated these Terms or if continued access poses a security or legal risk. You
          may stop using the Service at any time. Sections that by their nature should survive
          termination will survive, including intellectual property, disclaimers, and limitations
          of liability.
        </p>
      </LegalSection>

      <LegalSection title="12. Changes">
        <p>
          We may update these Terms from time to time. If we make material changes, we will post
          the updated Terms and revise the &quot;Last updated&quot; date above. Continued use of the
          Service after changes become effective constitutes acceptance of the revised Terms.
        </p>
      </LegalSection>

      <LegalSection title="13. Governing law">
        <p>
          These Terms are governed by the laws of the State of New York, without regard to conflict
          of law principles, except where mandatory local law applies.
        </p>
      </LegalSection>

      <LegalSection title="14. Contact">
        <p>
          Questions about these Terms may be sent to{" "}
          <a
            href="mailto:legal@freshbooked.com"
            className="underline hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            legal@freshbooked.com
          </a>
          .
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
