import type { Metadata } from "next";
import PublicPageShell from "@/components/publicPageShell";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description: "Terms for patients and healthcare professionals using NdụLinka.",
};

export default function TermsPage() {
  return (
    <PublicPageShell
      eyebrow="Terms of service · Effective December 14, 2026"
      title="Terms and Conditions"
      description="These terms explain the responsibilities of patients and healthcare professionals who use NdụLinka."
    >
      <section>
        <h2>1. About these terms</h2>
        <p>
          NdụLinka provides digital tools for connecting patients with independent healthcare professionals,
          arranging online consultations, and viewing health information features. By creating an account or
          using the service, you agree to these terms and our Refund Policy. If you do not agree, do not use
          the service. These terms are a general product draft and should be reviewed by qualified local counsel
          before being relied on as a legal agreement.
        </p>
      </section>

      <section>
        <h2>2. Accounts and acceptable use</h2>
        <ul>
          <li>Give accurate registration and contact information, keep your login credentials secure, and tell us if you suspect account misuse.</li>
          <li>Use the service lawfully and respectfully. Do not impersonate another person, submit fraudulent documents, interfere with the service, or misuse another person&apos;s health information.</li>
          <li>You are responsible for having a suitable device, internet access, and a private place for online consultations.</li>
          <li>NdụLinka may restrict or suspend access when reasonably needed for safety, suspected fraud, legal compliance, or serious breach of these terms.</li>
        </ul>
      </section>

      <section id="patients" className="scroll-mt-24">
        <h2>3. Patient terms</h2>
        <ul>
          <li>Provide complete and truthful health information, symptoms, medications, allergies, and contact details relevant to your consultation.</li>
          <li>Online consultations have limits and may not be suitable for every condition. A clinician may recommend an in-person examination, further tests, or urgent care.</li>
          <li>For severe, rapidly worsening, or potentially life-threatening symptoms, contact local emergency services or go to an emergency facility. Do not wait for a reply through NdụLinka.</li>
          <li>AI-generated lab explanations and other automated content are educational support only, may be incomplete or inaccurate, and are not a diagnosis, prescription, or substitute for professional medical advice.</li>
          <li>Pay the displayed consultation fee before a booking is confirmed. Appointment changes, cancellations, and refunds are handled under the published Refund Policy.</li>
          <li>Respect clinicians and do not record, distribute, or publish a consultation without the consent required by applicable law.</li>
        </ul>
      </section>

      <section id="doctors" className="scroll-mt-24">
        <h2>4. Healthcare professional terms</h2>
        <ul>
          <li>Provide accurate identity, qualifications, current licence or registration details, specialty, and other requested credentials. Maintain all professional authorisations required where you practise and where the patient is located.</li>
          <li>NdụLinka may review credentials and decide whether to list an account. Platform review is not a guarantee of competence, a professional endorsement, or a substitute for regulatory verification.</li>
          <li>Use the service only within your professional scope and applicable clinical, privacy, record-keeping, prescribing, and telehealth rules. Exercise independent professional judgment and decline or refer care when remote consultation is not appropriate.</li>
          <li>Keep availability accurate, attend confirmed consultations or promptly notify patients if you cannot attend, and provide clear clinical notes or follow-up instructions when appropriate.</li>
          <li>Protect patient confidentiality, use patient information only for care and permitted service purposes, and do not disclose or reuse it without a lawful basis.</li>
          <li>Fees, platform charges, payouts, cancellations, and refunds are subject to the amounts shown in the service and applicable platform policies. Do not solicit off-platform payment to bypass a confirmed booking.</li>
        </ul>
      </section>

      <section>
        <h2>5. Clinical relationship and platform role</h2>
        <p>
          Healthcare professionals listed on NdụLinka are independent providers. They—not NdụLinka—are
          responsible for their clinical decisions, advice, diagnosis, treatment, and professional obligations.
          NdụLinka provides technology and administrative features and does not itself provide medical care.
          A provider-patient relationship may arise directly between the patient and provider through a
          consultation, subject to the provider&apos;s applicable professional rules.
        </p>
      </section>

      <section>
        <h2>6. Health information, availability, and service limitations</h2>
        <p>
          Do not use the platform as an emergency service. Online availability, video calls, notifications,
          automated tools, and third-party payment or email services may be interrupted or unavailable.
          Use of health information features is subject to the information presented with those features and
          any applicable privacy notices. Do not upload information that you are not authorised to share.
        </p>
      </section>

      <section>
        <h2>7. Fees, cancellations, and refunds</h2>
        <p>
          Prices and payment instructions are shown before checkout. A booking is confirmed only when the
          required payment is verified. Refund requests and cancelled paid bookings are processed according
          to the Refund Policy; a displayed pending status means the request is still being reviewed or
          processed and is not confirmation that funds have already been returned.
        </p>
      </section>

      <section>
        <h2>8. Liability and changes</h2>
        <p>
          To the extent permitted by applicable law, NdụLinka is not responsible for independent providers&apos;
          clinical decisions, inaccurate information supplied by users, interruptions outside its reasonable
          control, or outcomes from relying on automated educational content. Nothing in these terms excludes
          a liability that cannot lawfully be excluded. We may update the service or these terms; material
          changes will be reflected here and the effective date updated. Continued use after an update means
          acceptance where permitted by law.
        </p>
      </section>

      <section>
        <h2>9. Contact</h2>
        <p>
          Questions about these terms can be sent to{" "}
          <a className="text-emerald-400 underline underline-offset-2" href="mailto:support@ndulinka.com">
            support@ndulinka.com
          </a>
          .
        </p>
      </section>
    </PublicPageShell>
  );
}
