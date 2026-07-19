import React, { useState } from 'react';
import { Icon } from '@iconify/react';

// ==========================================
// TypeScript Interfaces
// ==========================================

interface HeaderProps {
  onRequestSpecsClick: () => void;
}

interface TitleSectionProps {}

interface SpecsTabsProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

interface PerformanceEstimatorProps {}

interface HardwareVisualCardProps {}

interface ComplianceChecklistProps {}

interface ConsultationFormProps {
  email: string;
  securityClearance: string;
  isSubmitted: boolean;
  isLoading: boolean;
  onEmailChange: (email: string) => void;
  onRoleChange: (role: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

interface FooterProps {}

// ==========================================
// Helper Sub-Components
// ==========================================

const Header: React.FC<HeaderProps> = ({ onRequestSpecsClick }) => {
  return (
    <header className="border-b border-border bg-background/80 backdrop-blur sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        {/* Logo */}
        <div className="flex items-center gap-3 cursor-pointer">
          <div className="w-10 h-10 flex items-center justify-center shadow-md rounded-lg overflow-hidden">
            <img src="/CrebrlAI_Logo.png" alt="Crebrl AI Logo" className="w-full h-full object-cover" />
          </div>
          <div>
            <span className="font-heading font-bold text-xl tracking-tight text-foreground">Crebrl AI</span>
            <span className="block text-[10px] text-primary font-semibold tracking-widest uppercase">On-Premise Core</span>
          </div>
        </div>

        {/* Back Link & CTA */}
        <div className="flex items-center gap-6">
          <button 
            onClick={() => window.history.back()} 
            className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <Icon icon="lucide:arrow-left" className="text-lg" />
            Back
          </button>
          <button
            onClick={onRequestSpecsClick}
            className="px-5 py-2.5 bg-primary text-primary-foreground hover:bg-primary/90 transition-all rounded-lg text-sm font-semibold shadow-sm tracking-wide cursor-pointer"
          >
            Request Specs Document
          </button>
        </div>
      </div>
    </header>
  );
};

const TitleSection: React.FC<TitleSectionProps> = () => {
  return (
    <section className="py-12 bg-muted/30 border-b border-border">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <span className="text-xs font-bold tracking-widest text-primary uppercase">Hardware & Architecture</span>
            <h1 className="text-3xl sm:text-4xl font-heading font-bold text-foreground mt-2">Technical Specifications</h1>
            <p className="text-sm text-muted-foreground mt-2 max-w-xl">
              Deep-dive specs of the Crebrl Node-1 physical appliance, cluster architectures, model capabilities, and air-gapped security protocols.
            </p>
          </div>
          <div className="flex items-center gap-3 bg-card border border-border rounded-lg p-3 w-fit shrink-0">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="text-xs font-semibold text-foreground">Hardware Status: Certified Production Ready</span>
          </div>
        </div>
      </div>
    </section>
  );
};

const SpecsTabs: React.FC<SpecsTabsProps> = ({ activeTab, onTabChange }) => {
  return (
    <div className="space-y-8">
      {/* Tabs Header */}
      <div className="flex border-b border-border bg-muted/50 p-1.5 rounded-lg gap-2">
        <button
          onClick={() => onTabChange('compute')}
          className={`flex-1 py-2.5 px-4 rounded-md text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
            activeTab === 'compute'
              ? 'bg-card text-foreground shadow-sm border border-border/60'
              : 'text-muted-foreground hover:text-foreground hover:bg-card/50'
          }`}
        >
          1. Compute & Hardware
        </button>
        <button
          onClick={() => onTabChange('security')}
          className={`flex-1 py-2.5 px-4 rounded-md text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
            activeTab === 'security'
              ? 'bg-card text-foreground shadow-sm border border-border/60'
              : 'text-muted-foreground hover:text-foreground hover:bg-card/50'
          }`}
        >
          2. Security & Air-Gap
        </button>
        <button
          onClick={() => onTabChange('integrations')}
          className={`flex-1 py-2.5 px-4 rounded-md text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
            activeTab === 'integrations'
              ? 'bg-card text-foreground shadow-sm border border-border/60'
              : 'text-muted-foreground hover:text-foreground hover:bg-card/50'
          }`}
        >
          3. Integrations
        </button>
      </div>

      {/* Tab Content: Compute & Hardware */}
      {activeTab === 'compute' && (
        <div className="bg-card border border-border rounded-xl p-8 space-y-6 transition-all duration-300">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <h3 className="font-heading font-bold text-xl text-foreground">Crebrl Node-1 Enterprise</h3>
            <span className="text-xs font-bold bg-primary/10 text-primary px-2.5 py-1 rounded">Standard Rackmount 4U</span>
          </div>

          <p className="text-sm text-muted-foreground leading-relaxed">
            The Node-1 Enterprise is a custom-engineered 4U rackmount server optimized for high-throughput localized LLM execution, vector similarity search, and secure multi-tenant inference.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4">
            <div className="space-y-1">
              <span className="text-[10px] text-muted-foreground font-bold tracking-widest uppercase block">GPU Acceleration</span>
              <span className="text-sm font-bold text-foreground">4x NVIDIA H100 NVL (94GB HBM3 each)</span>
              <p className="text-xs text-muted-foreground">Engineered with high-speed NVLink bridges for seamless model parallelization.</p>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] text-muted-foreground font-bold tracking-widest uppercase block">System Memory</span>
              <span className="text-sm font-bold text-foreground">1.5TB DDR5 ECC RAM</span>
              <p className="text-xs text-muted-foreground">High-bandwidth system memory to support parallel indexing and caching.</p>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] text-muted-foreground font-bold tracking-widest uppercase block">Storage Array</span>
              <span className="text-sm font-bold text-foreground">32TB NVMe Gen5 SSD (RAID 10)</span>
              <p className="text-xs text-muted-foreground">Ultra-fast local storage dedicated to hosting raw model weights and databases.</p>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] text-muted-foreground font-bold tracking-widest uppercase block">Network Interfaces</span>
              <span className="text-sm font-bold text-foreground">2x 100GbE QSFP28 + Physical Kill-Switch</span>
              <p className="text-xs text-muted-foreground">High-throughput internal networking with optional physical WAN isolation.</p>
            </div>
          </div>

          <div className="border-t border-border pt-6 mt-6 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Power Consumption: <strong class="text-foreground">~1,800W Peak</strong></span>
            <span class="text-muted-foreground">Thermal Output: <strong class="text-foreground">6,140 BTU/hr</strong></span>
          </div>
        </div>
      )}

      {/* Tab Content: Security & Air-Gap */}
      {activeTab === 'security' && (
        <div className="bg-card border border-border rounded-xl p-8 space-y-6 transition-all duration-300">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <h3 className="font-heading font-bold text-xl text-foreground">Zero-Trust Security Architecture</h3>
            <span className="text-xs font-bold bg-emerald-500/10 text-emerald-600 px-2.5 py-1 rounded">Military Grade</span>
          </div>

          <p className="text-sm text-muted-foreground leading-relaxed">
            Designed for highly regulated environments. The Node-1 operates under a strict zero-trust model, ensuring data never leaves your physical perimeter.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4">
            <div className="space-y-1">
              <span className="text-[10px] text-muted-foreground font-bold tracking-widest uppercase block">Physical Air-Gap</span>
              <span className="text-sm font-bold text-foreground">Hardware Data Diodes</span>
              <p className="text-xs text-muted-foreground">Unidirectional data flow controllers physically prevent external network egress.</p>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] text-muted-foreground font-bold tracking-widest uppercase block">Encryption Standards</span>
              <span className="text-sm font-bold text-foreground">FIPS 140-3 Level 4 HSM</span>
              <p className="text-xs text-muted-foreground">Hardware Security Module manages cryptographic keys with active tamper-detection.</p>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] text-muted-foreground font-bold tracking-widest uppercase block">Access Control</span>
              <span className="text-sm font-bold text-foreground">RBAC & Local Active Directory</span>
              <p className="text-xs text-muted-foreground">Granular role-based access control integrated directly with your on-premise LDAP.</p>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] text-muted-foreground font-bold tracking-widest uppercase block">Audit Logging</span>
              <span className="text-sm font-bold text-foreground">Cryptographic WORM Drive</span>
              <p className="text-xs text-muted-foreground">Write-Once-Read-Many storage ensures tamper-proof compliance and audit trails.</p>
            </div>
          </div>

          <div className="border-t border-border pt-6 mt-6 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Compliance: <strong class="text-foreground">HIPAA, SOC2, GDPR Ready</strong></span>
            <span class="text-muted-foreground">Key Rotation: <strong class="text-foreground">Automated / Local Only</strong></span>
          </div>
        </div>
      )}

      {/* Tab Content: Integrations */}
      {activeTab === 'integrations' && (
        <div className="bg-card border border-border rounded-xl p-8 space-y-6 transition-all duration-300">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <h3 className="font-heading font-bold text-xl text-foreground">Enterprise Software Integrations</h3>
            <span className="text-xs font-bold bg-blue-500/10 text-blue-600 px-2.5 py-1 rounded">API & Cluster Native</span>
          </div>

          <p className="text-sm text-muted-foreground leading-relaxed">
            Seamlessly connect Crebrl Node-1 to your existing data pipelines, databases, and container orchestration platforms.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4">
            <div className="space-y-1">
              <span className="text-[10px] text-muted-foreground font-bold tracking-widest uppercase block">API Compatibility</span>
              <span className="text-sm font-bold text-foreground">OpenAI Schema REST & gRPC</span>
              <p className="text-xs text-muted-foreground">Drop-in replacement for existing cloud LLM integrations with zero code changes.</p>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] text-muted-foreground font-bold tracking-widest uppercase block">Container Orchestration</span>
              <span className="text-sm font-bold text-foreground">Kubernetes (K8s) Operator</span>
              <p className="text-xs text-muted-foreground">Native operator for automated scaling, health checks, and multi-node clustering.</p>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] text-muted-foreground font-bold tracking-widest uppercase block">Vector Databases</span>
              <span className="text-sm font-bold text-foreground">Milvus, Qdrant, pgvector</span>
              <p className="text-xs text-muted-foreground">Pre-configured high-speed connectors for real-time semantic search and RAG.</p>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] text-muted-foreground font-bold tracking-widest uppercase block">Data Ingestion</span>
              <span className="text-sm font-bold text-foreground">Apache Kafka & Local S3</span>
              <p className="text-xs text-muted-foreground">Stream data directly into local embedding pipelines securely and continuously.</p>
            </div>
          </div>

          <div className="border-t border-border pt-6 mt-6 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">SDK Support: <strong class="text-foreground">Python, TypeScript, Go</strong></span>
            <span class="text-muted-foreground">Latency: <strong class="text-foreground">&lt; 2ms Internal Hop</strong></span>
          </div>
        </div>
      )}
    </div>
  );
};

const PerformanceEstimator: React.FC<PerformanceEstimatorProps> = () => {
  return (
    <div className="bg-card border border-border rounded-xl p-8">
      <h4 className="font-heading font-bold text-lg text-foreground mb-4">Estimated Local Inference Speeds</h4>
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div>
            <span className="text-sm font-bold text-foreground block">Llama-3-70B (Instruct, 4-bit)</span>
            <span className="text-xs text-muted-foreground">Optimized TensorRT-LLM engine</span>
          </div>
          <div className="text-right">
            <span className="text-lg font-bold text-primary block">~120 tokens/sec</span>
            <span className="text-[10px] text-muted-foreground">Single-query latency: 12ms</span>
          </div>
        </div>
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div>
            <span className="text-sm font-bold text-foreground block">Crebrl-Custom-34B (Fine-tuned)</span>
            <span className="text-xs text-muted-foreground">Highly specific internal database model</span>
          </div>
          <div className="text-right">
            <span className="text-lg font-bold text-primary block">~180 tokens/sec</span>
            <span className="text-[10px] text-muted-foreground">Single-query latency: 8ms</span>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <span className="text-sm font-bold text-foreground block">Embedding Model (BGE-M3)</span>
            <span className="text-xs text-muted-foreground">For secure Vector search & RAG workflows</span>
          </div>
          <div className="text-right">
            <span className="text-lg font-bold text-primary block">~3,200 docs/sec</span>
            <span className="text-[10px] text-muted-foreground">Max chunk size: 8k tokens</span>
          </div>
        </div>
      </div>
    </div>
  );
};

const HardwareVisualCard: React.FC<HardwareVisualCardProps> = () => {
  return (
    <div className="bg-stone-900 text-stone-100 rounded-xl p-6 border border-stone-800 shadow-2xl relative overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#8c623908_1px,transparent_1px),linear-gradient(to_bottom,#8c623908_1px,transparent_1px)] bg-[size:3rem_3rem] pointer-events-none"></div>
      <img
        src="https://images.unsplash.com/photo-1558494949-ef010cbdcc31?q=80&w=2000&auto=format&fit=crop"
        alt="Hardware Appliance Spec View"
        className="w-full h-auto rounded-lg object-cover mb-6 border border-stone-800"
      />

      <div className="space-y-4">
        <div className="flex justify-between items-center text-xs border-b border-stone-800 pb-2">
          <span className="text-stone-400">Model Name</span>
          <span className="font-bold text-primary-foreground">Crebrl Node-1</span>
        </div>
        <div className="flex justify-between items-center text-xs border-b border-stone-800 pb-2">
          <span className="text-stone-400">Form Factor</span>
          <span className="font-bold text-primary-foreground">Standard 4U Rackmount</span>
        </div>
        <div className="flex justify-between items-center text-xs border-b border-stone-800 pb-2">
          <span className="text-stone-400">Egress Controls</span>
          <span className="font-bold text-emerald-400">Physically Air-Gapped</span>
        </div>
        <div className="flex justify-between items-center text-xs">
          <span className="text-stone-400">Deployment Time</span>
          <span className="font-bold text-primary-foreground">&lt; 4 Hours On-Site</span>
        </div>
      </div>
    </div>
  );
};

const ComplianceChecklist: React.FC<ComplianceChecklistProps> = () => {
  return (
    <div className="bg-card border border-border rounded-xl p-8 space-y-4">
      <h4 className="font-heading font-bold text-lg text-foreground">Compliance & Operations</h4>
      <div className="space-y-3">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <Icon icon="lucide:check" className="text-primary text-lg shrink-0" />
          <span>SOC 1, SOC 2 Type II, SOC 3 Compliant</span>
        </div>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <Icon icon="lucide:check" className="text-primary text-lg shrink-0" />
          <span>HIPAA-ready air-gapped encryption</span>
        </div>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <Icon icon="lucide:check" className="text-primary text-lg shrink-0" />
          <span>FIPS 140-3 Level 4 hardware encryption</span>
        </div>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <Icon icon="lucide:check" className="text-primary text-lg shrink-0" />
          <span>Compatible with Kubernetes (K8s) clusters</span>
        </div>
      </div>
    </div>
  );
};

const ConsultationForm: React.FC<ConsultationFormProps> = ({
  email,
  securityClearance,
  isSubmitted,
  isLoading,
  onEmailChange,
  onRoleChange,
  onSubmit,
}) => {
  return (
    <section id="contact" className="py-20 bg-muted/30 border-t border-border">
      <div className="max-w-3xl mx-auto px-6 text-center">
        <Icon icon="lucide:settings" className="text-4xl text-primary mx-auto mb-4" />
        <h2 className="text-3xl font-heading font-bold text-foreground mb-4">Request the Full Architecture Blueprint</h2>
        <p className="text-sm text-muted-foreground max-w-lg mx-auto mb-8">
          We provide complete, detailed physical and logical architecture PDFs for enterprise security and network compliance reviews.
        </p>

        <div className="bg-card border border-border rounded-xl p-8 shadow-md text-left max-w-md mx-auto">
          {isSubmitted ? (
            <div className="text-center py-8 space-y-4">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                <Icon icon="lucide:check-circle" className="text-3xl" />
              </div>
              <h3 className="font-heading font-bold text-xl text-foreground">Blueprint Requested!</h3>
              <p className="text-sm text-muted-foreground">
                We have received your request. The architecture blueprint PDF has been sent to <strong className="text-foreground">{email}</strong>.
              </p>
              <button
                onClick={() => window.location.reload()}
                className="mt-4 text-xs font-bold text-primary hover:underline cursor-pointer"
              >
                Submit another request
              </button>
            </div>
          ) : (
            <form className="space-y-4" onSubmit={onSubmit}>
              <div>
                <label className="block text-xs font-bold tracking-wider text-muted-foreground uppercase mb-1.5">
                  Your Professional Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => onEmailChange(e.target.value)}
                  placeholder="architect@company.com"
                  className="w-full bg-background border border-input rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
                />
              </div>
              <div>
                <label className="block text-xs font-bold tracking-wider text-muted-foreground uppercase mb-1.5">
                  Security Clearance / Role
                </label>
                <select
                  value={securityClearance}
                  onChange={(e) => onRoleChange(e.target.value)}
                  className="w-full bg-background border border-input rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
                >
                  <option>Chief Information Security Officer (CISO)</option>
                  <option>IT / Infrastructure Architect</option>
                  <option>AI / Data Science Lead</option>
                  <option>Executive / Business Leader</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-4 bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg text-sm font-bold uppercase tracking-wider shadow transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
              >
                {isLoading ? (
                  <>
                    <Icon icon="lucide:loader-2" className="animate-spin text-lg" />
                    Processing...
                  </>
                ) : (
                  'Download Architecture PDF'
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

const Footer: React.FC<FooterProps> = () => {
  return (
    <footer className="bg-stone-900 text-stone-400 py-12 border-t border-stone-800">
      <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between text-xs text-stone-500">
        <span>&copy; 2026 Crebrl AI Technologies Pvt. Ltd. All rights reserved.</span>
        <div className="flex gap-4 mt-4 sm:mt-0">
          <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="hover:text-stone-400 cursor-pointer">
            Back to Top
          </button>
          <a href="#" className="hover:text-stone-400">Privacy Policy</a>
          <a href="#" className="hover:text-stone-400">Terms of Service</a>
        </div>
      </div>
    </footer>
  );
};

// ==========================================
// Main Page Component
// ==========================================

const HardwareArchitectureSpecs: React.FC = () => {
  // State Variables
  const [activeTab, setActiveTab] = useState<string>('compute');
  const [email, setEmail] = useState<string>('');
  const [securityClearance, setSecurityClearance] = useState<string>('Chief Information Security Officer (CISO)');
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Event Handlers
  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
  };

  const handleEmailChange = (val: string) => {
    setEmail(val);
  };

  const handleRoleChange = (val: string) => {
    setSecurityClearance(val);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setIsLoading(true);
    // Simulate API call
    setTimeout(() => {
      setIsLoading(false);
      setIsSubmitted(true);
    }, 1500);
  };

  const scrollToContact = () => {
    const contactSection = document.getElementById('contact');
    if (contactSection) {
      contactSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen w-full bg-background flex flex-col relative text-foreground font-sans">
      {/* Injecting CSS Variables to guarantee exact theme colors */}
      <style>{`
        :root {
          --background: #FAF7F2;
          --foreground: #1C1917;
          --primary: #8C6239;
          --primary-foreground: #FAF7F2;
          --secondary: #EFECE6;
          --secondary-foreground: #1C1917;
          --muted: #F5F0E6;
          --muted-foreground: #706A60;
          --accent: #E8DFD4;
          --card: #FFFFFF;
          --border: #E5E0D8;
          --input: #E5E0D8;
          --ring: #8C6239;
          --radius: 0.5rem;
        }
      `}</style>

      {/* Header */}
      <Header onRequestSpecsClick={scrollToContact} />

      {/* Title Section */}
      <TitleSection />

      {/* Main Hardware Section */}
      <section className="py-16 max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 w-full">
        {/* Left Column: Interactive Tabbed Panel & Performance Estimator */}
        <div className="lg:col-span-7 space-y-8">
          <SpecsTabs activeTab={activeTab} onTabChange={handleTabChange} />
          <PerformanceEstimator />
        </div>

        {/* Right Column: Hardware Image & Spec Checklist */}
        <div className="lg:col-span-5 space-y-8">
          <HardwareVisualCard />
          <ComplianceChecklist />
        </div>
      </section>

      {/* Interactive Technical Consultation Form */}
      <ConsultationForm
        email={email}
        securityClearance={securityClearance}
        isSubmitted={isSubmitted}
        isLoading={isLoading}
        onEmailChange={handleEmailChange}
        onRoleChange={handleRoleChange}
        onSubmit={handleSubmit}
      />

      {/* Footer */}
      <Footer />
    </div>
  );
};

export default HardwareArchitectureSpecs;