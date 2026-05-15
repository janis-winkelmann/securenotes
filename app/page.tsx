"use client"

import { Button } from "@/components/ui/button";
import { ArrowRight, Lock, Zap, Shield, Layout, Github, FileCode, Code, RefreshCw } from "lucide-react";
import { Link } from '@/components/ui/link'
import { TopBar } from "@/components/TopBar"
import { useEffect, useState } from 'react'

const FeatureCard = ({ icon: Icon, title, description }: { icon: any, title: string, description: string }) => (
  <div className="group p-6 border bg-card text-card-foreground hover:bg-accent/5 transition-all duration-300">
    <div className="flex flex-col items-center text-center space-y-3">
      <div className="p-3 bg-background border group-hover:border-accent/50 transition-colors duration-300">
        <Icon className="h-6 w-6 text-accent group-hover:scale-110 transition-transform duration-300" />
      </div>
      <h3 className="font-medium lowercase">{title}</h3>
      <p className="text-sm text-muted-foreground lowercase leading-relaxed">{description}</p>
    </div>
  </div>
);

const Highlight = ({ children }: { children: React.ReactNode }) => (
  <span className="relative inline-block">
    <span className="absolute inset-0 bg-accent/10 -skew-y-1" aria-hidden="true" />
    <span className="relative text-foreground">{children}</span>
  </span>
);

const EncryptionPreview = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [hoveredLine, setHoveredLine] = useState<number | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [isEncrypting, setIsEncrypting] = useState(false);

  const noteContent = {
    title: "note.md",
    content: [
      "# Research Notes",
      "",
      "## Implementation",
      "- AES-256-GCM encryption",
      "- Zero-knowledge protocol",
      "- Perfect forward secrecy",
      "- Authenticated encryption",
    ]
  };

  const encryptedContent = {
    title: "note.encrypted",
    content: [
      "{",
      "  'kdf': 'argon2id',",
      "  'cipher': 'aes-256-gcm',",
      "  'salt': 'fh82kL8jK9...',",
      "  'iv': 'd93klP9mN2...',",
      "  'tag': 'k9h8g7f6e5...',",
      "}"
    ]
  };

  const handleEncrypt = () => {
    if (isEncrypting) return;
    setIsEncrypting(true);
    setIsTyping(true);

    setTimeout(() => {
      setCurrentStep(1);
      setTimeout(() => {
        setIsTyping(false);
      }, 1500);
    }, 500);
  };

  const handleReset = () => {
    if (currentStep === 0) return;
    setIsEncrypting(false);
    setIsTyping(true);
    setCurrentStep(0);
    setTimeout(() => {
      setIsTyping(false);
    }, 1500);
  };

  return (
    <>
      <div className="relative border bg-background/95 p-2 shadow-2xl group overflow-x-auto">
        <div className="border bg-card p-4 sm:p-8">
          <div className="space-y-4 sm:space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
              <div className="flex items-center space-x-3">
                <div className="h-2.5 w-2.5 bg-accent/40" />
                <div className="text-sm font-mono text-muted-foreground lowercase">
                  {currentStep === 0 ? noteContent.title : encryptedContent.title}
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <button
                  onClick={currentStep === 0 ? handleEncrypt : handleReset}
                  disabled={isEncrypting && currentStep === 0}
                  className={`relative px-3 py-1 text-xs border font-mono transition-all duration-300 ${currentStep === 0
                      ? 'text-accent hover:bg-accent/5 hover:border-accent/20 hover:scale-105 animate-pulse-subtle after:absolute after:inset-0 after:border after:border-accent/20 after:animate-ping-subtle after:pointer-events-none'
                      : 'text-muted-foreground hover:bg-muted/10'
                    } ${isEncrypting && currentStep === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {currentStep === 0 ? '$ encrypt' : '$ reset'}
                </button>
                <div className="flex items-center space-x-2 text-xs text-muted-foreground/50">
                  <Lock className="h-3 w-3" />
                  <span className="lowercase font-mono">
                    {currentStep === 0 ? "plaintext" : "encrypted"}
                  </span>
                </div>
              </div>
            </div>

            {/* Content Area */}
            <div className="relative min-h-[200px] font-mono text-[13px] sm:text-sm">
              {/* Plain Text */}
              <div
                className="absolute inset-0 space-y-0.5 transition-all duration-700"
                style={{
                  transform: `translateY(${currentStep === 0 ? '0' : '-10px'})`,
                  opacity: currentStep === 0 ? 1 : 0
                }}
              >
                {noteContent.content.map((line, index) => (
                  <div
                    key={index}
                    className="text-sm flex items-start space-x-2 p-1 -mx-1 group/line"
                    onMouseEnter={() => setHoveredLine(index)}
                    onMouseLeave={() => setHoveredLine(null)}
                  >
                    <span className="text-xs text-muted-foreground/30 select-none w-6 text-right">{index + 1}</span>
                    <span className={`flex-1 text-muted-foreground ${isTyping && hoveredLine === index ? 'typing-cursor' : ''}`}>
                      {line}
                    </span>
                  </div>
                ))}
              </div>

              {/* Encrypted Text */}
              <div
                className="absolute inset-0 space-y-0.5 transition-all duration-700"
                style={{
                  transform: `translateY(${currentStep === 1 ? '0' : '10px'})`,
                  opacity: currentStep === 1 ? 1 : 0
                }}
              >
                {encryptedContent.content.map((line, index) => (
                  <div
                    key={index}
                    className="text-sm flex items-start space-x-2 p-1 -mx-1 group/line"
                    onMouseEnter={() => setHoveredLine(index)}
                    onMouseLeave={() => setHoveredLine(null)}
                  >
                    <span className="text-xs text-accent/30 select-none w-6 text-right">{index + 1}</span>
                    <span className={`flex-1 text-accent ${isTyping && hoveredLine === index ? 'typing-cursor' : ''}`}>
                      {line}
                    </span>
                  </div>
                ))}
              </div>

              {/* Encryption Animation */}
              {isEncrypting && currentStep === 0 && (
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute inset-0 grid grid-cols-12 gap-px opacity-10">
                    {Array.from({ length: 48 }).map((_, i) => (
                      <div
                        key={i}
                        className="bg-accent/20"
                        style={{
                          animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                          animationDelay: `${i * 30}ms`
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Status Bar */}
            <div className="flex items-center justify-between text-xs font-mono">
              <div className="flex items-center space-x-2">
                <div className={`h-1.5 w-1.5 ${isEncrypting
                    ? 'bg-accent animate-pulse'
                    : 'bg-muted-foreground/50'
                  }`} />
                <span className="text-muted-foreground/50 lowercase">
                  {isEncrypting ? "encrypting..." : currentStep === 0 ? "ready" : "complete"}
                </span>
              </div>
              <div className="text-muted-foreground/50">
                {currentStep === 0 ? "0x00" : "0xff"}
              </div>
            </div>
          </div>
        </div>
      </div>
      <style jsx>{`
        @keyframes pulse-subtle {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.8;
          }
        }
        
        @keyframes ping-subtle {
          75%, 100% {
            transform: scale(1.1);
            opacity: 0;
          }
        }
        
        .animate-pulse-subtle {
          animation: pulse-subtle 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        
        .animate-ping-subtle {
          animation: ping-subtle 2s cubic-bezier(0, 0, 0.2, 1) infinite;
        }
      `}</style>
    </>
  );
};

export default function LandingPage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const cookies = document.cookie.split(';');
    const accountNumberCookie = cookies.find(cookie => cookie.trim().startsWith('accountNumber='));
    setIsLoggedIn(!!accountNumberCookie);
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar
        logoLink="/"
        getButtonConfig={(isLoggedIn) => ({
          text: isLoggedIn ? 'dashboard' : 'login',
          link: isLoggedIn ? '/dashboard' : '/login',
        })}
        isLoggedIn={isLoggedIn}
      />
      <main className="flex-1 relative">
        {/* Background Pattern */}
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.05)_50%,transparent_100%)] bg-[length:8px_100%] opacity-20" />

        {/* Hero Section */}
        <div className="flex flex-col items-center justify-center pt-12 sm:pt-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl text-center space-y-6 sm:space-y-8">
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-1000">
              <h1 className="text-3xl sm:text-4xl md:text-6xl font-bold tracking-tight lowercase">
                your thoughts, <span className="text-accent">secured.</span>
              </h1>
              <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto lowercase leading-relaxed px-2 space-y-1">
                <span className="inline-block">a minimalist note-taking experience with</span>{" "}
                <Highlight>uncompromising privacy</Highlight>.{" "}
                <span className="inline-block">end-to-end encrypted, blazingly fast, and completely private.</span>
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 justify-center animate-in fade-in slide-in-from-bottom-4 duration-1000 delay-200">
              <Link href="/register">
                <Button size="lg" className="w-full sm:w-auto lowercase group">
                  get started
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
            </div>
          </div>

          {/* Preview Section */}
          <div className="mt-12 sm:mt-16 w-full max-w-5xl mx-auto px-2 sm:px-4">
            <EncryptionPreview />
          </div>

          {/* Features Section */}
          <div className="mt-24 sm:mt-32 w-full max-w-5xl mx-auto px-4">
            <div className="text-center mb-12 sm:mb-16 space-y-2">
              <h2 className="text-xl sm:text-2xl font-semibold lowercase">why choose us?</h2>
              <p className="text-sm sm:text-base text-muted-foreground lowercase">everything you need, nothing you don't.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              <FeatureCard
                icon={Shield}
                title="end-to-end encryption"
                description="your notes are encrypted before they leave your device. only you can read them."
              />
              <FeatureCard
                icon={Zap}
                title="lightning fast"
                description="optimized for speed and responsiveness. no lag, no waiting."
              />
              <FeatureCard
                icon={Layout}
                title="clean interface"
                description="minimalist design that lets you focus on what matters - your notes."
              />
              <FeatureCard
                icon={Code}
                title="open source"
                description="fully transparent and community-driven. inspect the code, contribute, and make it your own."
              />
              <FeatureCard
                icon={FileCode}
                title="markdown support"
                description="write in markdown. format your notes with ease and flexibility."
              />
              <FeatureCard
                icon={RefreshCw}
                title="regular updates"
                description="continuous improvements and new features. always evolving to serve you better."
              />
            </div>
          </div>

          {/* Final CTA Section */}
          <div className="my-24 sm:my-32 text-center px-4">
            <div className="inline-flex items-center justify-center p-1 bg-accent/10 text-accent text-sm mb-6 sm:mb-8 border border-transparent hover:border-accent/20 transition-colors">
              <span className="px-3 lowercase">no tracking. no analytics. just notes.</span>
            </div>
            <div className="space-y-4 sm:space-y-6 max-w-2xl mx-auto">
              <h2 className="text-2xl sm:text-3xl font-bold lowercase">ready to take control of your notes?</h2>
              <p className="text-base sm:text-lg text-muted-foreground lowercase">join thousands of privacy-conscious users today.</p>
              <Link href="/register">
                <Button size="lg" className="lowercase group">
                  start writing
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t">
        <div className="max-w-5xl mx-auto px-4 py-4 sm:py-6">
          <div className="flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0">
            <p className="text-sm text-muted-foreground lowercase">
              built with <Highlight>privacy</Highlight> in mind
            </p>
            <div className="flex items-center space-x-4">
              <a
                href="https://github.com/janis-winkelmann/secure-notes"
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-accent transition-colors p-2 -m-2 group"
              >
                <Github className="h-5 w-5 group-hover:scale-110 transition-transform" />
                <span className="sr-only">github repository</span>
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
