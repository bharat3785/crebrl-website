import React, { useState } from 'react';
import { Icon } from '@iconify/react';

// ==========================================
// TYPES & INTERFACES
// ==========================================

interface RoiCalculatorProps {
  activeEmployees: number;
  queriesPerDay: number;
  onEmployeesChange: (value: number) => void;
  onQueriesChange: (value: number) => void;
}

interface ContactFormProps {
  contactEmail: string;
  companyName: string;
  seatCount: string;
  onEmailChange: (value: string) => void;
  onCompanyNameChange: (value: string) => void;
  onSeatCountChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  isSubmitting: boolean;
  submitSuccess: boolean;
}

// ==========================================
// HELPER SUB-COMPONENTS
// ==========================================

const TopBanner: React.FC = () => {
  return (
    <div className="bg-primary text-primary-foreground text-xs py-2 px-4 text-center font-medium tracking-wider uppercase flex items-center justify-center gap-1.5">
      <Icon icon="lucide:shield" className="text-sm" />
      Air-Gapped Private AI Core v2.4 Now Certified for ISO 27001 &amp; SOC3 Compliance
    </div>
  );
};

const Header: React.FC = () => {
  return (
    <header className="border-b border-border bg-background/80 backdrop-blur sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        {/* Logo */}
        <a href="#" className="flex items-center gap-3">
          <div className="w-10 h-10 flex items-center justify-center shadow-md rounded-lg overflow-hidden">
            <img src="/CrebrlAI_Logo.png" alt="Crebrl AI Logo" className="w-full h-full object-cover" />
          </div>
          <div>
            <span className="font-heading font-bold text-xl tracking-tight text-foreground block">Crebrl AI</span>
            <span className="block text-[10px] text-primary font-semibold tracking-widest uppercase">On-Premise Core</span>
          </div>
        </a>

        {/* Navigation */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-muted-foreground">
          <a href="#" className="text-foreground border-b-2 border-primary py-1">Home</a>
          <a href="#problem" className="hover:text-foreground transition-colors py-1">The Problem</a>
          <a href="#appliance" className="hover:text-foreground transition-colors py-1">The Appliance</a>
          <a href="#workflow" className="hover:text-foreground transition-colors py-1">How It Works</a>
          <a href="#calculator" className="hover:text-foreground transition-colors py-1">ROI Calculator</a>
        </nav>

        {/* Action Button */}
        <div className="flex items-center gap-4">
          <a href="#calculator" className="hidden sm:inline-flex text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors">
            Calculate ROI
          </a>
          <a href="#contact" className="px-5 py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 transition-all rounded-lg text-sm font-semibold shadow-sm tracking-wide">
            Talk to Us
          </a>
        </div>
      </div>
    </header>
  );
};

const Hero: React.FC = () => {
  return (
    <section className="relative py-16 lg:py-24 overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Hero Text */}
        <div className="lg:col-span-7 flex flex-col justify-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-muted text-primary text-xs font-semibold tracking-wider uppercase mb-6 w-fit">
            <Icon icon="lucide:shield" className="text-sm" />
            Architect of Private Intelligence
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-heading font-bold text-foreground leading-tight mb-6">
            Enterprise AI that <br className="hidden sm:inline" />
            <span className="text-primary italic font-normal">never leaves</span> your walls.
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed mb-8 max-w-xl">
            Crebrl delivers private, air-gapped AI appliances for the enterprise — deployed directly on your secure infrastructure, governed strictly by your internal policies, and priced with one flat annual license. No per-query metering. No data leakage.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <a href="#contact" className="px-8 py-4 bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg text-center font-bold tracking-wide transition-all shadow-md flex items-center justify-center gap-2">
              <Icon icon="lucide:calendar" className="text-lg" />
              Request Executive Demo
            </a>
            <a href="#appliance" className="px-8 py-4 bg-secondary text-secondary-foreground hover:bg-accent border border-border rounded-lg text-center font-semibold tracking-wide transition-all flex items-center justify-center gap-2">
              Explore the Hardware Node
              <Icon icon="lucide:arrow-right" className="text-lg" />
            </a>
          </div>
        </div>

        {/* Hero Diagram Visual */}
        <div className="lg:col-span-5 relative flex justify-center">
          <div className="w-full max-w-md bg-card rounded-2xl border border-border p-8 shadow-xl relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent pointer-events-none"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-6">
                <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">Your Secure Perimeter</span>
                <span className="flex items-center gap-1.5 text-xs text-emerald-600 font-bold bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Air-Gapped Active
                </span>
              </div>
              {/* Interactive Architecture Diagram Embed */}
              <div className="border border-dashed border-border/80 rounded-xl p-4 bg-muted/30 flex items-center justify-center">
                <img src="https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&auto=format&fit=crop" alt="Infrastructure Diagram" className="max-h-64 object-contain rounded-xl" />
              </div>
              <div className="mt-6 space-y-3">
                <div className="flex items-center justify-between text-xs text-muted-foreground border-b border-border pb-2">
                  <span>Data Sovereignty</span>
                  <span className="font-semibold text-foreground">100% Guaranteed</span>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground border-b border-border pb-2">
                  <span>Infrastructure</span>
                  <span className="font-semibold text-foreground">On-Prem / Private Cloud</span>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Network Protocol</span>
                  <span className="font-semibold text-foreground">Zero External WAN Calls</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const MetricsStrip: React.FC = () => {
  return (
    <section className="border-y border-border bg-muted/50 py-10">
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-8 text-center divide-y md:divide-y-0 md:divide-x divide-border">
        <div className="pt-6 md:pt-0 flex flex-col items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-3">
            <Icon icon="lucide:shield" className="text-2xl" />
          </div>
          <span className="font-heading font-bold text-3xl text-foreground">100%</span>
          <span className="text-sm text-muted-foreground font-medium mt-1">On-Premise &amp; Air-Gapped Deployed</span>
        </div>
        <div className="pt-6 md:pt-0 flex flex-col items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-3">
            <Icon icon="lucide:clipboard" className="text-2xl" />
          </div>
          <span className="font-heading font-bold text-3xl text-foreground">1 Flat</span>
          <span className="text-sm text-muted-foreground font-medium mt-1">Annual License &amp; Unlimited Queries</span>
        </div>
        <div className="pt-6 md:pt-0 flex flex-col items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-3">
            <Icon icon="lucide:zap" className="text-2xl" />
          </div>
          <span className="font-heading font-bold text-3xl text-foreground">$0.00</span>
          <span className="text-sm text-muted-foreground font-medium mt-1">Per-Query Cloud API Fees</span>
        </div>
      </div>
    </section>
  );
};

const ProblemSection: React.FC = () => {
  return (
    <section id="problem" class="py-20 bg-background">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-xs font-bold tracking-widest text-primary uppercase">The Reality of Modern AI</span>
          <h2 className="text-3xl sm:text-4xl font-heading font-bold text-foreground mt-2 mb-4">The Hidden Friction with Cloud AI</h2>
          <p className="text-muted-foreground">
            While public LLMs are powerful, renting intelligence from third-party clouds introduces severe friction for enterprise security, legal compliance, and predictable scaling.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Card 1: Cost */}
          <div className="bg-card border border-border rounded-xl p-8 hover:shadow-md transition-all">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-6">
              <Icon icon="lucide:credit-card" className="text-2xl" />
            </div>
            <h3 className="font-heading font-bold text-xl text-foreground mb-3">Unbounded Token Bills</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Every prompt is a meter running. Cloud AI platforms charge per token, per query, and per seat — creating unpredictable costs that scale out of control as your team adopts AI.
            </p>
          </div>

          {/* Card 2: Sovereignty */}
          <div className="bg-card border border-border rounded-xl p-8 hover:shadow-md transition-all">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-6">
              <Icon icon="lucide:lock" className="text-2xl" />
            </div>
            <h3 className="font-heading font-bold text-xl text-foreground mb-3">Data Leaves the Perimeter</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Contracts, proprietary financials, and sensitive customer records are transmitted to third-party cloud servers. This raises critical questions that security teams struggle to clear.
            </p>
          </div>

          {/* Card 3: Predictability */}
          <div className="bg-card border border-border rounded-xl p-8 hover:shadow-md transition-all">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-6">
              <Icon icon="lucide:refresh-cw" className="text-2xl" />
            </div>
            <h3 className="font-heading font-bold text-xl text-foreground mb-3">Unpredictable API Changes</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Third-party vendors revise system models, change pricing models, and alter access limits at will. Your enterprise AI strategy shouldn't depend on another company's roadmap.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

const ApplianceSection: React.FC = () => {
  return (
    <section id="appliance" className="py-20 bg-stone-900 text-stone-100 relative overflow-hidden">
      {/* Grid overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#8c623908_1px,transparent_1px),linear-gradient(to_bottom,#8c623908_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none"></div>
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Hardware Image */}
          <div className="lg:col-span-6">
            <div className="relative rounded-2xl overflow-hidden border border-stone-800 bg-stone-950/80 p-4 shadow-2xl">
              <img src="https://images.unsplash.com/photo-1558494949-ef010cbdcc31?q=80&w=2000&auto=format&fit=crop" alt="Crebrl AI Hardware Appliance" className="w-full h-auto rounded-xl object-cover" />
              <div className="absolute bottom-6 left-6 right-6 bg-stone-900/90 backdrop-blur border border-stone-800 rounded-lg p-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-primary font-bold tracking-widest uppercase">Hardware Node Specs</span>
                  <h4 className="text-sm font-bold text-primary-foreground mt-1">Crebrl Node-1 Enterprise</h4>
                </div>
                <a href="#contact" className="text-xs font-semibold text-primary hover:text-primary-foreground hover:bg-primary px-3 py-1.5 rounded transition-all">
                  Full Specs
                </a>
              </div>
            </div>
          </div>

          {/* Hardware Text */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <span className="text-xs font-bold tracking-widest text-primary uppercase mb-3">Physical Infrastructure</span>
            <h2 className="text-3xl sm:text-4xl font-heading font-bold text-primary-foreground mb-6">
              One secure appliance. <br />One flat license.
            </h2>
            <p className="text-stone-400 leading-relaxed mb-8">
              We deploy a complete private AI appliance inside your secure environment — tailored explicitly to your enterprise workflows and data lakes. It runs entirely within your data center or private virtual cloud, requiring zero external dependencies for inference.
            </p>

            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-primary shrink-0 mt-1">
                  <Icon icon="lucide:check" className="text-sm" />
                </div>
                <div>
                  <h4 className="font-bold text-stone-200">Pre-Configured LLM Stack</h4>
                  <p className="text-xs text-stone-400">Arrives loaded with highly customized, fine-tuned models ready for your corporate data.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-primary shrink-0 mt-1">
                  <Icon icon="lucide:check" className="text-sm" />
                </div>
                <div>
                  <h4 className="font-bold text-stone-200">Air-Gapped Compliance</h4>
                  <p className="text-xs text-stone-400">Hardware switches physically isolate external networks to guarantee absolute data sovereignty.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-primary shrink-0 mt-1">
                  <Icon icon="lucide:check" className="text-sm" />
                </div>
                <div>
                  <h4 className="font-bold text-stone-200">Plug-and-Play Integration</h4>
                  <p className="text-xs text-stone-400">Connects directly to your PostgreSQL, S3, or SharePoint servers using secure native APIs.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const WorkflowSection: React.FC = () => {
  return (
    <section id="workflow" className="py-20 bg-background">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-xs font-bold tracking-widest text-primary uppercase">Implementation Process</span>
          <h2 className="text-3xl sm:text-4xl font-heading font-bold text-foreground mt-2 mb-4">Seamless Enterprise Deployment</h2>
          <p className="text-muted-foreground">
            Deploying private AI shouldn't take months. Our streamlined 3-step lifecycle gets your executive team up and running safely and predictably.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          {/* Connecting Line for Desktop */}
          <div className="hidden md:block absolute top-1/2 left-1/4 right-1/4 h-[1px] bg-border -translate-y-12 z-0"></div>

          {/* Step 1 */}
          <div className="bg-card border border-border rounded-xl p-8 relative z-10 flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center text-primary-foreground shadow-md mb-6">
              <Icon icon="lucide:download" className="text-2xl" />
            </div>
            <span className="text-xs font-bold text-primary tracking-widest uppercase mb-1">Step 01</span>
            <h3 className="font-heading font-bold text-xl text-foreground mb-3">Deploy</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Install the Crebrl AI appliance directly within your physical data center, private cloud, or air-gapped server room.
            </p>
          </div>

          {/* Step 2 */}
          <div className="bg-card border border-border rounded-xl p-8 relative z-10 flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center text-primary-foreground shadow-md mb-6">
              <Icon icon="lucide:settings" className="text-2xl" />
            </div>
            <span className="text-xs font-bold text-primary tracking-widest uppercase mb-1">Step 02</span>
            <h3 className="font-heading font-bold text-xl text-foreground mb-3">Operate</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Connect your internal databases, file servers, and applications natively. Enable secure access for authorized teams.
            </p>
          </div>

          {/* Step 3 */}
          <div className="bg-card border border-border rounded-xl p-8 relative z-10 flex flex-col items-center text-center">
            <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center text-primary-foreground shadow-md mb-6">
              <Icon icon="lucide:chart-bar" className="text-2xl" />
            </div>
            <span className="text-xs font-bold text-primary tracking-widest uppercase mb-1">Step 03</span>
            <h3 className="font-heading font-bold text-xl text-foreground mb-3">Scale</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Empower unlimited teams to build custom workflows and query secure databases under one predictable flat annual license.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

const RoiCalculator: React.FC<RoiCalculatorProps> = ({
  activeEmployees,
  queriesPerDay,
  onEmployeesChange,
  onQueriesChange,
}) => {
  // Calculations based on standard GPT-4 enterprise token pricing models
  // Estimated Cloud Cost = activeEmployees * queriesPerDay * 30 days * 0.025 (average token cost factor)
  const cloudCost = Math.round(activeEmployees * queriesPerDay * 30 * 0.025);
  const crebrlCost = 4160; // Fixed monthly equivalent of the annual license
  const annualizedSavings = Math.max(0, (cloudCost - crebrlCost) * 12);

  return (
    <section id="calculator" className="py-20 bg-muted/30 border-t border-border">
      <div className="max-w-5xl mx-auto px-6">
        <div className="bg-card border border-border rounded-2xl p-8 md:p-12 shadow-xl">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-7">
              <span className="text-xs font-bold tracking-widest text-primary uppercase">ROI Calculator</span>
              <h3 className="text-2xl sm:text-3xl font-heading font-bold text-foreground mt-2 mb-4">Compare Cloud vs. Private AI Cost</h3>
              <p className="text-sm text-muted-foreground leading-relaxed mb-6">
                Estimate your monthly savings when shifting from metered cloud-based API tokens to Crebrl's flat-rate physical appliance.
              </p>

              {/* Interactive Sliders */}
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between text-sm font-semibold text-foreground mb-2">
                    <span>Monthly Active Employees Using AI</span>
                    <span className="text-primary font-bold">{activeEmployees.toLocaleString()} Users</span>
                  </div>
                  <input
                    type="range"
                    min="100"
                    max="10000"
                    step="100"
                    value={activeEmployees}
                    onChange={(e) => onEmployeesChange(Number(e.target.value))}
                    className="w-full h-2 bg-secondary rounded-full appearance-none cursor-pointer accent-primary focus:outline-none"
                  />
                  <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                    <span>100</span>
                    <span>10,000</span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-sm font-semibold text-foreground mb-2">
                    <span>Average Queries Per Employee / Day</span>
                    <span className="text-primary font-bold">{queriesPerDay} Queries</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="200"
                    step="5"
                    value={queriesPerDay}
                    onChange={(e) => onQueriesChange(Number(e.target.value))}
                    className="w-full h-2 bg-secondary rounded-full appearance-none cursor-pointer accent-primary focus:outline-none"
                  />
                  <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                    <span>5</span>
                    <span>200</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Savings Panel */}
            <div className="md:col-span-5 bg-stone-900 text-stone-100 rounded-xl p-6 flex flex-col justify-between h-full border border-stone-800">
              <div>
                <span className="text-[10px] text-primary font-bold tracking-widest uppercase">Estimated Cloud Cost</span>
                <div className="text-2xl font-bold text-stone-300 line-through">
                  ${cloudCost.toLocaleString()}
                  <span className="text-xs text-stone-500 font-normal">/mo</span>
                </div>

                <div className="mt-4">
                  <span className="text-[10px] text-emerald-500 font-bold tracking-widest uppercase">Crebrl Flat-Rate Cost</span>
                  <div className="text-3xl font-bold text-primary-foreground">
                    ${crebrlCost.toLocaleString()}
                    <span className="text-xs text-stone-400 font-normal">/mo equivalent</span>
                  </div>
                </div>
              </div>

              <div className="border-t border-stone-800 pt-6 mt-6">
                <div className="text-[10px] text-stone-400 uppercase tracking-wider font-semibold">Your Annualized Savings</div>
                <div className="text-3xl font-heading font-bold text-primary">
                  ${annualizedSavings.toLocaleString()}
                </div>
                <p className="text-[10px] text-stone-500 mt-1">Based on standard GPT-4 enterprise token pricing models.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const ContactForm: React.FC<ContactFormProps> = ({
  contactEmail,
  companyName,
  seatCount,
  onEmailChange,
  onCompanyNameChange,
  onSeatCountChange,
  onSubmit,
  isSubmitting,
  submitSuccess,
}) => {
  return (
    <section id="contact" className="py-20 bg-background border-t border-border">
      <div className="max-w-4xl mx-auto px-6 text-center">
        <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary mx-auto mb-6">
          <Icon icon="lucide:shield" className="text-3xl" />
        </div>
        <h2 className="text-3xl sm:text-4xl font-heading font-bold text-foreground mb-4">Secure your intelligence perimeter.</h2>
        <p className="text-muted-foreground max-w-xl mx-auto mb-8">
          Schedule a private consultation with our solutions architects to discuss physical deployment, custom model fine-tuning, and air-gapped architecture.
        </p>

        <div className="bg-card border border-border rounded-xl p-8 max-w-lg mx-auto shadow-md text-left">
          {submitSuccess ? (
            <div className="text-center py-8 space-y-4">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <Icon icon="lucide:check-circle" className="text-2xl" />
              </div>
              <h3 className="font-heading font-bold text-xl text-foreground">Consultation Requested!</h3>
              <p className="text-sm text-muted-foreground">
                Thank you for reaching out. A Crebrl solutions architect will contact you at <strong className="text-foreground">{contactEmail}</strong> within 24 business hours.
              </p>
            </div>
          ) : (
            <form className="space-y-4" onSubmit={onSubmit}>
              <div>
                <label className="block text-xs font-bold tracking-wider text-muted-foreground uppercase mb-1.5">Work Email</label>
                <input
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => onEmailChange(e.target.value)}
                  placeholder="executive@company.com"
                  className="w-full bg-background border border-input rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold tracking-wider text-muted-foreground uppercase mb-1.5">Company Name</label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => onCompanyNameChange(e.target.value)}
                    placeholder="Enterprise Corp"
                    className="w-full bg-background border border-input rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold tracking-wider text-muted-foreground uppercase mb-1.5">Estimated Seat Count</label>
                  <select
                    value={seatCount}
                    onChange={(e) => onSeatCountChange(e.target.value)}
                    className="w-full bg-background border border-input rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
                  >
                    <option>100 - 500 seats</option>
                    <option>500 - 2,000 seats</option>
                    <option>2,000+ seats</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg text-sm font-bold uppercase tracking-wider shadow transition-all flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {isSubmitting ? (
                  <>
                    <Icon icon="lucide:loader-2" className="animate-spin text-lg" />
                    Processing...
                  </>
                ) : (
                  'Book Security Consultation'
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

const Footer: React.FC = () => {
  return (
    <footer className="bg-stone-900 text-stone-400 py-12 border-t border-stone-800">
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
        <div className="md:col-span-1">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 flex items-center justify-center shadow-sm rounded overflow-hidden">
              <img src="/CrebrlAI_Logo.png" alt="Crebrl AI Logo" className="w-full h-full object-cover" />
            </div>
            <span className="font-heading font-bold text-lg text-primary-foreground tracking-tight">Crebrl AI</span>
          </div>
          <p className="text-xs text-stone-500 leading-relaxed">
            The sovereign enterprise AI platform. Secure, air-gapped physical appliances governed strictly by your corporate policies.
          </p>
        </div>

        <div>
          <h4 className="text-primary-foreground text-xs font-bold tracking-widest uppercase mb-4">Navigate</h4>
          <ul className="space-y-2 text-xs">
            <li><a href="#" className="hover:text-primary-foreground transition-colors">Home</a></li>
            <li><a href="#problem" className="hover:text-primary-foreground transition-colors">The Problem</a></li>
            <li><a href="#appliance" className="hover:text-primary-foreground transition-colors">The Appliance</a></li>
            <li><a href="#workflow" className="hover:text-primary-foreground transition-colors">How It Works</a></li>
          </ul>
        </div>

        <div>
          <h4 className="text-primary-foreground text-xs font-bold tracking-widest uppercase mb-4">Company</h4>
          <ul className="space-y-2 text-xs">
            <li><span className="hover:text-primary-foreground transition-colors">Crebrl Technologies Pvt. Ltd.</span></li>
            <li><span className="text-stone-500">Pune, Maharashtra, India</span></li>
            <li><a href="#" className="hover:text-primary-foreground transition-colors">Security &amp; Certifications</a></li>
          </ul>
        </div>

        <div>
          <h4 className="text-primary-foreground text-xs font-bold tracking-widest uppercase mb-4">Connect</h4>
          <ul className="space-y-2 text-xs">
            <li className="flex items-center gap-2">
              <Icon icon="lucide:mail" className="text-sm" />
              <a href="mailto:hello@crebrl.ai" className="hover:text-primary-foreground transition-colors">hello@crebrl.ai</a>
            </li>
            <li className="flex items-center gap-2">
              <Icon icon="lucide:globe" className="text-sm" />
              <a href="#" className="hover:text-primary-foreground transition-colors">LinkedIn</a>
            </li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 border-t border-stone-800 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-stone-500">
        <span>© 2026 Crebrl AI Technologies Pvt. Ltd. All rights reserved.</span>
        <div className="flex gap-4 mt-4 sm:mt-0">
          <a href="#" className="hover:text-stone-400">Privacy Policy</a>
          <a href="#" className="hover:text-stone-400">Terms of Service</a>
        </div>
      </div>
    </footer>
  );
};

// ==========================================
// MAIN PAGE COMPONENT
// ==========================================

const EnterpriseLandingPage: React.FC = () => {
  // State Variables
  const [activeEmployees, setActiveEmployees] = useState<number>(1250);
  const [queriesPerDay, setQueriesPerDay] = useState<number>(40);
  const [contactEmail, setContactEmail] = useState<string>('');
  const [companyName, setCompanyName] = useState<string>('');
  const [seatCount, setSeatCount] = useState<string>('100 - 500 seats');

  // Form Submission States
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitSuccess, setSubmitSuccess] = useState<boolean>(false);

  // Event Handlers
  const handleEmployeesChange = (value: number) => {
    setActiveEmployees(value);
  };

  const handleQueriesChange = (value: number) => {
    setQueriesPerDay(value);
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch('https://formspree.io/f/mqerqngv', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: contactEmail,
          company: companyName,
          seats: seatCount
        })
      });
      
      if (response.ok) {
        setSubmitSuccess(true);
      }
    } catch (error) {
      console.error('Error submitting form:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-background flex flex-col relative text-foreground font-sans">
      {/* Top Banner */}
      <TopBanner />

      {/* Header */}
      <Header />

      {/* Hero Section */}
      <Hero />

      {/* Metrics Strip */}
      <MetricsStrip />

      {/* Problem Section */}
      <ProblemSection />

      {/* Appliance Section */}
      <ApplianceSection />

      {/* Workflow Section */}
      <WorkflowSection />

      {/* ROI Calculator */}
      <RoiCalculator
        activeEmployees={activeEmployees}
        queriesPerDay={queriesPerDay}
        onEmployeesChange={handleEmployeesChange}
        onQueriesChange={handleQueriesChange}
      />

      {/* Contact Form */}
      <ContactForm
        contactEmail={contactEmail}
        companyName={companyName}
        seatCount={seatCount}
        onEmailChange={setContactEmail}
        onCompanyNameChange={setCompanyName}
        onSeatCountChange={setSeatCount}
        onSubmit={handleContactSubmit}
        isSubmitting={isSubmitting}
        submitSuccess={submitSuccess}
      />

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default EnterpriseLandingPage;