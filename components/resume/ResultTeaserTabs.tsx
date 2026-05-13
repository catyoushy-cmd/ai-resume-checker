'use client'

import { useState } from 'react'
import { FileText, LayoutList, Mail, Lock } from 'lucide-react'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'

type Props = {
  name: string
  title: string
}

export default function ResultTeaserTabs({ name, title }: Props) {
  const [tab, setTab] = useState('preview')

  return (
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList className="w-full sm:w-auto grid grid-cols-3 sm:flex">
        <TabsTrigger value="preview" className="flex items-center justify-center gap-1.5 min-w-0">
          <FileText className="h-3.5 w-3.5 hidden sm:inline-block shrink-0" />
          <span className="truncate"><span className="hidden sm:inline">Превью </span>Резюме</span>
        </TabsTrigger>
        <TabsTrigger value="hh" className="flex items-center justify-center gap-1.5 min-w-0">
          <LayoutList className="h-3.5 w-3.5 hidden sm:inline-block shrink-0" />
          <span className="truncate">hh.ru</span>
        </TabsTrigger>
        <TabsTrigger value="cover" className="flex items-center justify-center gap-1.5 min-w-0">
          <Mail className="h-3.5 w-3.5 hidden sm:inline-block shrink-0" />
          <span className="truncate">Письмо</span>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="preview">
        <TeaserFrame>
          <ResumeTeaser name={name} title={title} />
        </TeaserFrame>
      </TabsContent>

      <TabsContent value="hh">
        <TeaserFrame>
          <HhTeaser />
        </TeaserFrame>
      </TabsContent>

      <TabsContent value="cover">
        <TeaserFrame>
          <CoverTeaser />
        </TeaserFrame>
      </TabsContent>
    </Tabs>
  )
}

function TeaserFrame({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="relative rounded-xl overflow-hidden mt-3 min-h-[480px]"
      style={{ background: 'var(--card)', border: '1px solid var(--ink-line)' }}
      aria-hidden="true"
    >
      {children}
      {/* Lock overlay — visual cue */}
      <div
        className="absolute top-4 right-4 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium"
        style={{ background: 'var(--surface)', border: '1px solid var(--ink-line-strong)', color: 'hsl(var(--foreground) / 0.7)' }}
      >
        <Lock className="h-3 w-3" />
        Доступно после оплаты
      </div>
      {/* Bottom fade */}
      <div
        className="absolute bottom-0 left-0 right-0 h-32 pointer-events-none"
        style={{ background: 'linear-gradient(to bottom, transparent, var(--card))' }}
      />
    </div>
  )
}

// ── Resume preview teaser — name + title + skeleton sections ──
function ResumeTeaser({ name, title }: { name: string; title: string }) {
  return (
    <div className="p-6 sm:p-8 space-y-6 text-sm leading-relaxed select-none">
      <div className="pb-4" style={{ borderBottom: '2px solid var(--accent-raw)' }}>
        <h2 className="text-2xl font-bold tracking-tight" style={{ letterSpacing: '-0.02em' }}>{name}</h2>
        <p className="text-base font-medium mt-0.5" style={{ color: 'var(--accent-raw)' }}>{title}</p>
        <div className="skel-shimmer h-2.5 w-48 rounded mt-2" />
      </div>

      <SectionSkeleton title="О себе" lines={3} />
      <ExperienceSkeleton />
      <ExperienceSkeleton short />
      <SkillsSkeleton />
    </div>
  )
}

// ── hh.ru export teaser — copy-blocks layout ──
function HhTeaser() {
  return (
    <div className="p-6 sm:p-7 space-y-4 select-none">
      <div className="text-[13px]" style={{ color: 'hsl(var(--foreground) / 0.6)' }}>
        Каждая секция — отдельный блок для копирования в форму hh.ru
      </div>

      {[
        { title: 'Желаемая должность', lines: 1 },
        { title: 'Опыт работы — Senior Frontend в Яндекс', lines: 4 },
        { title: 'Опыт работы — Middle Frontend в Контур', lines: 3 },
        { title: 'Ключевые навыки', lines: 1 },
      ].map((b, i) => (
        <div
          key={i}
          className="rounded-lg overflow-hidden"
          style={{ background: 'var(--surface)', border: '1px solid var(--ink-line)' }}
        >
          <div
            className="flex items-center justify-between px-4 py-2.5"
            style={{ borderBottom: '1px solid var(--ink-line)', background: 'var(--surface-2)' }}
          >
            <span className="text-[12px] font-semibold" style={{ color: 'hsl(var(--foreground) / 0.85)' }}>
              {b.title}
            </span>
            <div
              className="rounded-md px-2.5 py-0.5 text-[10px]"
              style={{ background: 'var(--bg-2)', color: 'hsl(var(--foreground) / 0.5)' }}
            >
              Скопировать
            </div>
          </div>
          <div className="px-4 py-3 space-y-2">
            {Array.from({ length: b.lines }).map((_, j) => (
              <div key={j} className="skel-shimmer h-2.5 rounded" style={{ width: `${85 - j * 6}%` }} />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

// ── Cover letter teaser — paragraphs with sign-off ──
function CoverTeaser() {
  return (
    <div className="p-6 sm:p-7 select-none">
      <div className="text-[13px] mb-4" style={{ color: 'hsl(var(--foreground) / 0.6)' }}>
        Сопроводительное письмо под эту вакансию — без AI-следов и канцелярита
      </div>
      <div
        className="rounded-lg p-5 space-y-3"
        style={{ background: 'var(--surface)', border: '1px solid var(--ink-line)' }}
      >
        <div className="skel-shimmer h-2.5 rounded" style={{ width: '24%' }} />
        <div className="space-y-2 pt-2">
          <div className="skel-shimmer h-2.5 rounded" style={{ width: '94%' }} />
          <div className="skel-shimmer h-2.5 rounded" style={{ width: '78%' }} />
        </div>
        <div className="space-y-2 pt-3">
          <div className="skel-shimmer h-2.5 rounded" style={{ width: '96%' }} />
          <div className="skel-shimmer h-2.5 rounded" style={{ width: '92%' }} />
          <div className="skel-shimmer h-2.5 rounded" style={{ width: '88%' }} />
          <div className="skel-shimmer h-2.5 rounded" style={{ width: '64%' }} />
        </div>
        <div className="space-y-2 pt-3">
          <div className="skel-shimmer h-2.5 rounded" style={{ width: '82%' }} />
          <div className="skel-shimmer h-2.5 rounded" style={{ width: '48%' }} />
        </div>
        <div className="space-y-2 pt-4">
          <div className="skel-shimmer h-2.5 rounded" style={{ width: '24%' }} />
        </div>
      </div>
    </div>
  )
}

function SectionSkeleton({ title, lines }: { title: string; lines: number }) {
  return (
    <div className="space-y-2.5">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--accent-raw)' }}>
        {title}
      </h3>
      <div className="space-y-1.5">
        {Array.from({ length: lines }).map((_, i) => (
          <div key={i} className="skel-shimmer h-2.5 rounded" style={{ width: `${95 - i * 8}%` }} />
        ))}
      </div>
    </div>
  )
}

function ExperienceSkeleton({ short }: { short?: boolean }) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between">
        <div className="skel-shimmer h-3 rounded" style={{ width: '48%' }} />
        <div className="skel-shimmer h-2.5 rounded" style={{ width: '20%' }} />
      </div>
      <div className="space-y-1.5 pl-4">
        <div className="skel-shimmer h-2.5 rounded" style={{ width: '92%' }} />
        <div className="skel-shimmer h-2.5 rounded" style={{ width: '85%' }} />
        {!short && <div className="skel-shimmer h-2.5 rounded" style={{ width: '76%' }} />}
      </div>
    </div>
  )
}

function SkillsSkeleton() {
  return (
    <div className="space-y-2.5">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--accent-raw)' }}>
        Навыки
      </h3>
      <div className="flex flex-wrap gap-1.5">
        {[18, 14, 22, 16, 20, 14, 18, 22].map((w, i) => (
          <div
            key={i}
            className="skel-shimmer h-6 rounded-md"
            style={{ width: `${w * 4}px`, background: 'linear-gradient(90deg, var(--accent-soft) 0%, var(--bg-2) 50%, var(--accent-soft) 100%)' }}
          />
        ))}
      </div>
    </div>
  )
}
