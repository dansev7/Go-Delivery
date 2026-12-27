import type { ReactNode } from 'react';
import { BackButton, Card, Screen, T } from './ui';

/** A page of titled paragraphs, such as the terms */
export function InfoPage({ title, intro, sections, children }: { title: string; intro?: string; sections: [string, string][]; children?: ReactNode }) {
  return (
    <Screen>
      <BackButton />
      <T as="title" style={{ marginTop: 18, marginBottom: 14 }}>{title}</T>
      {intro ? <T style={{ fontSize: 17, lineHeight: 26, marginBottom: 16 }}>{intro}</T> : null}
      {sections.length > 0 && (
        <Card style={{ gap: 18 }}>
          {sections.map(([heading, body]) => <T key={heading}><T as="name">{heading}{'\n'}</T>{body}</T>)}
        </Card>
      )}
      {children}
    </Screen>
  );
}
