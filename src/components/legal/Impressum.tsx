import { LegalPage, LegalH2 } from './LegalPage';

/**
 * Impressum / Legal Notice — legally required under § 5 DDG (German Digital
 * Services Act, successor to § 5 TMG) for a service made available to users in
 * Germany. Stampfix is operated by a Canadian company; the mandatory provider
 * details are disclosed here.
 *
 * Provider details completed for launch. Optional refinement: add the German
 * postal code (PLZ) to the Würzburg address for completeness.
 *
 * Not legal advice — have counsel review before public launch.
 */
export function Impressum() {
  return (
    <LegalPage title="Impressum / Legal Notice" lastUpdated="1 January 2027">
      <p>
        Angaben gemäß § 5 DDG (Digitale-Dienste-Gesetz). / Information pursuant to § 5 of the
        German Digital Services Act (DDG).
      </p>

      <LegalH2>Diensteanbieter / Service provider</LegalH2>
      <p>
        17999658 Canada Inc., handelnd als (d/b/a) „Stampfix“<br />
        Rechtsform / Legal form: Corporation (Kanada / Canada)<br />
        28-16223 23A Ave<br />
        Surrey, BC V3Z 6P4<br />
        Kanada / Canada
      </p>

      <LegalH2>Vertreten durch / Represented by</LegalH2>
      <p>
        Mohit Tomar (Direktor / Director)<br />
        28-16223 23A Ave, Surrey, BC V3Z 6P4, Kanada / Canada<br />
        E-Mail: hello@stampfix.app
      </p>

      <p>
        Das Unternehmen wird von Vancouver, Kanada, aus geführt und bietet Stampfix von dort aus weltweit an,
        auch in Deutschland. / The company is run from Vancouver, Canada, and offers Stampfix worldwide from
        there, including in Germany.
      </p>

      <LegalH2>Kontakt / Contact</LegalH2>
      <p>
        E-Mail: hello@stampfix.app<br />
        Telefon / Phone: +49 176 47335005
      </p>

      <LegalH2>Registereintrag / Company register</LegalH2>
      <p>
        Registernummer / Corporation number: 17999658<br />
        Registergericht / Registering authority: Corporations Canada
      </p>

      <LegalH2>Umsatzsteuer-ID / VAT ID</LegalH2>
      <p>
        Umsatzsteuer-Identifikationsnummer gemäß § 27 a UStG / VAT identification number:{' '}
        Nicht umsatzsteuerlich registriert / Not VAT-registered
      </p>

      <LegalH2>Vertretung in der EU / EU representative (Art. 27 GDPR)</LegalH2>
      <p>
        Als außerhalb der EU ansässiges Unternehmen hat Stampfix gemäß Art. 27 DSGVO einen
        Vertreter in der Union benannt. / As a company established outside the EU, Stampfix has
        appointed a representative in the Union under Article 27 GDPR:
      </p>
      <p>
        Abhishek Abhishek<br />
        Wilhelm-Dahl-Straße 21<br />
        Würzburg, Deutschland / Germany<br />
        E-Mail: hello@stampfix.app
      </p>
      <p>
        Abhishek Abhishek ist Ansprechpartner für Datenschutzfragen in der EU. Mit dieser Aufgabe ist
        weder die Geschäftsführung noch der Abschluss von Verträgen für das Unternehmen verbunden. /
        Abhishek Abhishek is the contact for data-protection matters in the EU. This role does not include
        managing the company or concluding contracts on its behalf.
      </p>
      <p>
        Weitere Angaben finden Sie in unserer{' '}
        <a href="/privacy" className="underline">Datenschutzerklärung</a>. / Further details are set out in our{' '}
        <a href="/privacy" className="underline">Privacy Policy</a>.
      </p>

      <LegalH2>Verantwortlich für den Inhalt / Responsible for content (§ 18 Abs. 2 MStV)</LegalH2>
      <p>
        Abhishek Abhishek<br />
        Wilhelm-Dahl-Straße 21<br />
        Würzburg, Deutschland / Germany
      </p>

      <LegalH2>Verbraucherstreitbeilegung / Consumer dispute resolution</LegalH2>
      <p>
        Die von der Europäischen Kommission bereitgestellte Plattform zur Online-Streitbeilegung (OS) wurde
        zum 20. Juli 2025 eingestellt. / The European Commission’s Online Dispute Resolution (ODR) platform
        was discontinued on 20 July 2025. Stampfix richtet sich primär an Unternehmen (B2B); wir sind gemäß
        § 36 VSBG weder verpflichtet noch bereit, an Streitbeilegungsverfahren vor einer
        Verbraucherschlichtungsstelle teilzunehmen. / Stampfix serves primarily businesses (B2B); pursuant to
        § 36 VSBG we are neither obligated nor willing to participate in dispute-resolution proceedings before
        a consumer arbitration body.
      </p>

      <LegalH2>Haftung für Inhalte / Liability for content</LegalH2>
      <p>
        Als Diensteanbieter sind wir gemäß § 7 Abs. 1 DDG für eigene Inhalte auf diesen Seiten nach
        den allgemeinen Gesetzen verantwortlich. Nach §§ 8 bis 10 DDG sind wir jedoch nicht
        verpflichtet, übermittelte oder gespeicherte fremde Informationen zu überwachen. Bei
        Bekanntwerden von Rechtsverletzungen entfernen wir die betreffenden Inhalte umgehend.
      </p>

      <LegalH2>Haftung für Links / Liability for links</LegalH2>
      <p>
        Unser Angebot enthält Links zu externen Websites Dritter, auf deren Inhalte wir keinen
        Einfluss haben. Für diese fremden Inhalte ist stets der jeweilige Anbieter verantwortlich.
        Bei Bekanntwerden von Rechtsverletzungen werden wir derartige Links umgehend entfernen.
      </p>

      <LegalH2>Urheberrecht / Copyright</LegalH2>
      <p>
        Die durch Stampfix erstellten Inhalte und Werke auf diesen Seiten unterliegen dem
        kanadischen und internationalen Urheberrecht. Beiträge Dritter sind als solche
        gekennzeichnet. Vervielfältigung, Bearbeitung oder Verbreitung außerhalb der Grenzen des
        Urheberrechts bedürfen unserer schriftlichen Zustimmung.
      </p>

      <p className="text-xs text-gray-400 pt-8 border-t notion-border mt-8">
        Last updated: 18 July 2026
      </p>
    </LegalPage>
  );
}
