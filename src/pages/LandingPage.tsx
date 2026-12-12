import type { ReactElement } from "react";
import { SECTIONS, STEP_IDS } from "../config";
import type { Copy } from "../content";
import { ChatHud } from "../molecules/ChatHud";
import { MeasureHud } from "../molecules/MeasureHud";
import { OrderTracker } from "../molecules/OrderTracker";
import { PaidHud } from "../molecules/PaidHud";
import { StockHud } from "../molecules/StockHud";
import { ClosingCta } from "../organisms/ClosingCta";
import { DeliverySection } from "../organisms/DeliverySection";
import { FaqSection } from "../organisms/FaqSection";
import { FeatureSection } from "../organisms/FeatureSection";
import { FlashiSection } from "../organisms/FlashiSection";
import { Hero } from "../organisms/Hero";
import { MetricsSection } from "../organisms/MetricsSection";
import { PartnerSection } from "../organisms/PartnerSection";
import { PlansSection } from "../organisms/PlansSection";
import { PromiseSection } from "../organisms/PromiseSection";
import { SiteFooter } from "../organisms/SiteFooter";
import { SiteHeader, type Prefs } from "../organisms/SiteHeader";
import { VerdictExplorer } from "../organisms/VerdictExplorer";
import { VerticalsSection } from "../organisms/VerticalsSection";
import { COMMUNITY_SPAM } from "../story/features";
import { LandingTemplate } from "../templates/LandingTemplate";

type Props = Prefs & { copy: Copy };

/**
 * Every section has its own 3D stage. The first half is one order's journey (answer, sell,
 * get paid, deliver, measure) with what surrounds each step; the second is everything that
 * feeds it and protects it: content, publishing, email, the app, backups, who it is for,
 * the associate brand, plans, questions and the start.
 */
export function LandingPage({ copy, ...prefs }: Props): ReactElement {
  const tap = copy.hero.tap;
  return (
    <LandingTemplate header={<SiteHeader copy={copy} prefs={prefs} />} tracker={<OrderTracker copy={copy} />} footer={<SiteFooter copy={copy} />}>
      <Hero copy={copy} sound={prefs.sound} music={prefs.music} onSound={prefs.onSound} onMusic={prefs.onMusic} />
      <MetricsSection copy={copy} />
      <PromiseSection id={SECTIONS.chat} step={0} scene="chat" copy={copy.chat} tap={tap} poster="feliz" flip>
        <ChatHud copy={copy} />
      </PromiseSection>
      <FeatureSection id={SECTIONS.community} feature="community" scene="community" copy={copy.community} all={copy} flagged={COMMUNITY_SPAM} />
      <PromiseSection id={SECTIONS.stock} step={1} scene="stock" copy={copy.stock} tap={tap} poster="idle" flip>
        <StockHud copy={copy} />
      </PromiseSection>
      <FeatureSection id={SECTIONS.catalog} feature="catalog" scene="catalog" copy={copy.catalog} all={copy} mode="now" />
      <PromiseSection id={SECTIONS.paid} step={2} scene="paid" copy={copy.paid} tap={tap} poster="vendio" flip>
        <PaidHud copy={copy} />
      </PromiseSection>
      <VerdictExplorer copy={copy} />
      <FeatureSection id={SECTIONS.methods} feature="methods" scene="methods" copy={copy.methods} all={copy} poster="vendio" />
      <DeliverySection copy={copy} step={3} />
      <PromiseSection id={SECTIONS.measure} step={4} scene="meta-ads" copy={copy.measure} tap={tap} poster="pantalla">
        <MeasureHud copy={copy} />
      </PromiseSection>
      <FeatureSection id={SECTIONS.studio} feature="studio" scene="studio" copy={copy.studio} all={copy} mode="now" step={STEP_IDS.length} flip />
      <FeatureSection id={SECTIONS.publish} feature="publish" scene="publish" copy={copy.publish} all={copy} mode="now" poster="vendio" />
      <FeatureSection id={SECTIONS.email} feature="email" scene="email" copy={copy.email} all={copy} mode="now" flip />
      <FlashiSection copy={copy} />
      <FeatureSection
        id={SECTIONS.backup}
        feature="backup"
        scene="backup"
        copy={copy.backup}
        all={copy}
        flip
        extra={
          <p className="vault-sample points-block" data-reveal>
            <span className="vault-label">{copy.backup.sampleLabel}</span>
            <span className="vault-number">{copy.backup.sample}</span>
          </p>
        }
      />
      <VerticalsSection copy={copy} />
      <PartnerSection copy={copy} />
      <PlansSection copy={copy} />
      <FaqSection copy={copy} />
      <ClosingCta copy={copy} />
    </LandingTemplate>
  );
}
