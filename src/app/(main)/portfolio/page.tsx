'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Briefcase,
  Camera,
  CheckCircle2,
  DollarSign,
  FileText,
  Globe,
  Images,
  Lightbulb,
  Link2,
  MapPin,
  Star,
  User,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import PortfolioForm, {
  type PortfolioCompletionStatus,
} from '../settings/_components/portfolio-form';
import { PublishCard } from '../settings/_components/publish-card';
import { containerVariants, itemVariants } from '@/lib/animations';
import { PageHeader } from '@/components/page-header';
import type { TrainerProfile } from '@/models/portfolio';

type ChecklistItem = {
  icon: React.ComponentType<{ className?: string }>;
  key: string;
  done: (s: PortfolioCompletionStatus) => boolean;
};

const checklistItems: ChecklistItem[] = [
  { icon: User, key: 'tip_headline', done: (s) => s.headline.trim().length > 0 },
  { icon: FileText, key: 'tip_bio', done: (s) => s.bio.trim().length > 0 },
  { icon: Camera, key: 'tip_profile_photo', done: (s) => s.profilePhoto },
  { icon: MapPin, key: 'tip_location', done: (s) => s.location },
  { icon: DollarSign, key: 'tip_pricing', done: (s) => s.pricing },
  { icon: Star, key: 'tip_tags', done: (s) => s.tagCount > 0 },
  { icon: Link2, key: 'tip_social', done: (s) => s.socialCount > 0 },
  { icon: Images, key: 'tip_gallery', done: (s) => s.galleryCount > 0 },
  { icon: Globe, key: 'tip_publish', done: (s) => s.published },
];

export default function PortfolioPage() {
  const t = useTranslations('Portfolio');
  const [status, setStatus] = useState<PortfolioCompletionStatus | null>(null);
  const [profile, setProfile] = useState<TrainerProfile | null>(null);

  const handlePublishChanged = (next: TrainerProfile) => {
    setProfile(next);
    setStatus((prev) => (prev ? { ...prev, published: next.is_published } : prev));
  };

  const doneCount = status ? checklistItems.filter((item) => item.done(status)).length : 0;

  return (
    <div className="min-h-full bg-background">
      <motion.div
        className="relative z-10 container mx-auto pt-2 pb-8 px-4 lg:px-6"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <PageHeader
          icon={Briefcase}
          title={t('Portfolio')}
          description={t('portfolio_description')}
        />

        <motion.p
          variants={itemVariants}
          className="-mt-3 mb-6 flex items-start gap-1.5 text-xs text-muted-foreground"
        >
          <Lightbulb className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground/70 mr-1.5">
              {t('sidebar_tip_label')}
            </span>
            {t('portfolio_tip')}
          </span>
        </motion.p>

        <div className="grid lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <motion.div variants={itemVariants} className="min-w-0 lg:col-span-1">
            <div className="sticky top-32 space-y-4">
              {/* Publish card first: it is the main action, and the sticky sidebar can be
                  taller than the viewport, which would hide anything at the bottom. */}
              <PublishCard profile={profile} status={status} onChanged={handlePublishChanged} />

              {/* Checklist card */}
              <div className="rounded-xl bg-card border border-border/60 p-4 space-y-4">
                {/* Header + counter */}
                <div className="flex items-center justify-between">
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground/70">
                    {t('checklist_title')}
                  </p>
                  <span
                    className={`text-xs font-bold tabular-nums ${
                      doneCount === checklistItems.length
                        ? 'text-success'
                        : doneCount > 0
                          ? 'text-warning'
                          : 'text-muted-foreground'
                    }`}
                  >
                    {doneCount}/{checklistItems.length}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      doneCount === checklistItems.length
                        ? 'bg-success'
                        : doneCount > checklistItems.length / 2
                          ? 'bg-warning'
                          : 'bg-primary'
                    }`}
                    style={{ width: `${(doneCount / checklistItems.length) * 100}%` }}
                  />
                </div>

                {/* Items */}
                <ul className="space-y-1.5">
                  {checklistItems.map(({ icon: Icon, key, done }) => {
                    const isDone = status ? done(status) : false;
                    return (
                      <li
                        key={key}
                        className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 transition-colors ${
                          isDone ? 'bg-success/8' : 'hover:bg-muted/50'
                        }`}
                      >
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 transition-colors ${
                            isDone ? 'text-success' : 'text-muted-foreground/25'
                          }`}
                        />
                        <span
                          className={`flex items-center gap-1.5 text-sm transition-colors ${
                            isDone
                              ? 'text-foreground font-medium line-through decoration-success/50'
                              : 'text-muted-foreground'
                          }`}
                        >
                          <Icon
                            className={`h-3.5 w-3.5 shrink-0 ${isDone ? 'text-success' : ''}`}
                          />
                          {t(key)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </motion.div>

          {/* Form */}
          <motion.div variants={itemVariants} className="min-w-0 lg:col-span-3">
            <PortfolioForm onStatusChange={setStatus} onProfileChange={setProfile} />
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
