import * as React from 'npm:react@18.3.1';
import { Html, Head, Body, Container, Heading, Text, Preview, Section } from 'npm:@react-email/components@0.0.22';
import type { TemplateEntry } from './registry.ts';
import { isvOrderConfirmation } from '../isvOrder.ts';

interface Props { company?: string; orderId?: string; offer?: string; included?: string; registered?: string; extra?: string; total?: string; regular?: string; period?: string; invoicing?: string; steps?: string[]; note?: string }

/** Orderbekräftelse till beställaren av ISV Presence. Allt innehåll är fast eller hämtat ur registret och beställningens strukturerade val. */
function Email({ company = '', orderId = '', offer = '', included = '', registered = '', extra = '', total = '', regular = '', period = '', invoicing = '', steps = [], note = '' }: Props) {
  const rows: [string, string][] = [['Företag', company], ['Orderreferens', orderId], ['Beställt erbjudande', offer], ['Produkter som ingår', included], ...(registered ? [['Era registrerade produkter i dag', registered] as [string, string]] : []), ['Extra produkter', extra], ['Totalpris', total], ['Därefter', regular], ['Avtalsperiod', period], ['Fakturering', invoicing]];
  return (
    <Html lang="sv" dir="ltr">
      <Head />
      <Preview>Vi har tagit emot er beställning av ISV Presence 2027</Preview>
      <Body style={main}>
        <Container style={container}>
          <Section style={header}><Text style={brand}>d365.se</Text><Heading style={h1}>Tack för er beställning</Heading></Section>
          <Text style={text}>Vi har tagit emot er beställning av ISV Presence. Här är en sammanfattning.</Text>
          <Section style={box}>
            {rows.map(([label, value]) => (<React.Fragment key={label}><Text style={labelStyle}>{label}</Text><Text style={valueStyle}>{value}</Text></React.Fragment>))}
          </Section>
          <Heading as="h2" style={h2}>Det här händer nu</Heading>
          {steps.map((step, i) => <Text key={step} style={text}>{i + 1}. {step}</Text>)}
          <Text style={muted}>{note}</Text>
          <Text style={text}>Har ni frågor eller ser något som inte stämmer? Svara på det här mejlet.</Text>
          <Text style={text}>Med vänliga hälsningar,<br />Thomas Laine<br />Medgrundare, d365.se</Text>
          <Text style={muted}>d365.se drivs av Moveahead AB (Dynamic Factory).</Text>
        </Container>
      </Body>
    </Html>
  );
}

export const template = {
  component: Email,
  subject: 'Orderbekräftelse: ISV Presence 2027 på d365.se',
  displayName: 'Orderbekräftelse ISV Presence',
  previewData: isvOrderConfirmation({ orderId: '00000000-0000-0000-0000-000000000000', vendorName: 'Exempelföretag AB', productNames: ['Exempelprodukt A', 'Exempelprodukt B'], selection: { kind: 'isv', extra_apps: 1, mediation: false, start_date: '2026-12-10' } }),
} satisfies TemplateEntry;

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif', color: '#181512' };
const container = { padding: '28px', maxWidth: '600px' };
const header = { backgroundColor: '#15130f', padding: '24px', borderBottom: '4px solid #b23d19' };
const brand = { color: '#ffffff', fontSize: '14px', margin: '0 0 8px' };
const h1 = { color: '#ffffff', fontSize: '24px', margin: '0' };
const h2 = { fontSize: '18px', margin: '28px 0 8px' };
const text = { fontSize: '15px', lineHeight: '23px', margin: '12px 0' };
const muted = { fontSize: '13px', lineHeight: '20px', color: '#5f5a54', margin: '12px 0' };
const box = { border: '1px solid #e2ddd6', padding: '8px 20px 16px', margin: '16px 0' };
const labelStyle = { fontSize: '12px', color: '#5f5a54', textTransform: 'uppercase' as const, letterSpacing: '0.06em', margin: '14px 0 2px' };
const valueStyle = { fontSize: '15px', lineHeight: '22px', margin: '0', wordBreak: 'break-word' as const };
