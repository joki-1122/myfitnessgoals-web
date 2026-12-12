'use client';

import { ExerciseTemplate, CreateExercise } from '@/models/exercise';
import { ExerciseModality, MuscleGroup, Equipment } from '@/constants/enums';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Dumbbell,
  GripVertical,
  Info,
  Loader2,
  Plus,
  Search,
} from 'lucide-react';
import Image from 'next/image';
import { memo, useCallback, useEffect, useState } from 'react';
import { ExerciseTemplateInfoModal } from '@/components/exercise/exercise-template-info-modal';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useLocale, useTranslations } from 'next-intl';
import { ExerciseDialog } from '@/components/app-dialog';
import { ExerciseEditor } from '@/components/exercise/app-exercise-editor';
import { createExercise, getExercises } from '@/lib/services';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;
const ALL_FILTER_VALUE = 'all';

type SourceTab = 'all' | 'system' | 'mine';

const sourceTabToMine = (tab: SourceTab): boolean | undefined => {
  if (tab === 'mine') return true;
  if (tab === 'system') return false;
  return undefined;
};

const createDefaultExercise = (): CreateExercise => ({
  name: '',
  description: '',
  link: '',
  modality: ExerciseModality.WeightAndReps,
  primary_muscle_groups: [],
  secondary_muscle_groups: [],
  equipments: [],
});

interface ExerciseTemplateCardProps {
  template: ExerciseTemplate;
  onInfoClick: (template: ExerciseTemplate) => void;
  onCopyClick: (template: ExerciseTemplate) => void;
}

const ExerciseTemplateCard = memo(function ExerciseTemplateCard({
  template,
  onInfoClick,
  onCopyClick,
}: ExerciseTemplateCardProps) {
  const tExercise = useTranslations('Exercise');
  const tShared = useTranslations();
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `template-${template.id}`,
    data: {
      type: 'template',
      template,
    },
  });

  const style = isDragging
    ? { opacity: 0.4, willChange: 'transform' as const }
    : transform
      ? { transform: CSS.Translate.toString(transform) }
      : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-card border border-border/30 transition-colors select-none ${
        isDragging
          ? 'cursor-default shadow-lg'
          : 'cursor-grab active:cursor-grabbing hover:bg-accent/40 hover:border-border/60'
      }`}
      aria-label={template.name}
      {...attributes}
      {...listeners}
    >
      <GripVertical className="h-4 w-4 text-muted-foreground/40 flex-shrink-0" aria-hidden="true" />
      {template.image_url ? (
        <Image
          src={template.image_url}
          alt={template.name}
          width={28}
          height={28}
          className="w-7 h-7 rounded-full object-cover flex-shrink-0"
          draggable={false}
        />
      ) : (
        <div
          className="w-7 h-7 rounded-full bg-muted flex items-center justify-center flex-shrink-0"
          aria-hidden="true"
        >
          <Dumbbell className="h-3.5 w-3.5 text-muted-foreground/60" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-normal text-sm truncate">{template.name}</span>
        </div>
        <div className="flex items-center gap-1 mt-1 flex-wrap">
          {template.modality && (
            <Badge variant="info" className="text-[10px] px-1.5 py-0 h-4 leading-none">
              {tExercise(`modality_${template.modality}`)}
            </Badge>
          )}
          {template.primary_muscle_groups?.slice(0, 2).map((m) => (
            <Badge key={m} variant="secondary" className="text-[10px] px-1.5 py-0 h-4 leading-none">
              {tShared(m)}
            </Badge>
          ))}
          {(template.primary_muscle_groups?.length ?? 0) > 2 && (
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 leading-none">
              +{template.primary_muscle_groups!.length - 2}
            </Badge>
          )}
        </div>
      </div>
      <div className="flex items-center gap-0.5 flex-shrink-0">
        {(template.created_by === null || template.created_by === undefined) && (
          <button
            type="button"
            className="p-1 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
            onClick={(e) => {
              e.stopPropagation();
              onCopyClick(template);
            }}
            onPointerDown={(e) => e.stopPropagation()}
            aria-label={tExercise('copy_exercise')}
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
        )}
        <button
          type="button"
          className="p-1 rounded-md hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
          onClick={(e) => {
            e.stopPropagation();
            onInfoClick(template);
          }}
          onPointerDown={(e) => e.stopPropagation()}
          aria-label={tExercise('exercise_info')}
        >
          <Info className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
});

const getActiveFilter = (value: string) => (value === ALL_FILTER_VALUE ? undefined : value);

const getErrorMessage = (error: unknown) => (error instanceof Error ? error.message : undefined);

export function ExerciseTemplateList() {
  const locale = useLocale();
  const t = useTranslations('routines');
  const tExercise = useTranslations('Exercise');
  const tShared = useTranslations();
  const templatesLoadErrorMessage = t('failed_to_load_templates');

  const [templates, setTemplates] = useState<ExerciseTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [initialLoad, setInitialLoad] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<string>(ALL_FILTER_VALUE);
  const [selectedEquipment, setSelectedEquipment] = useState<string>(ALL_FILTER_VALUE);
  const [sourceTab, setSourceTab] = useState<SourceTab>('all');

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCopyMode, setIsCopyMode] = useState(false);
  const [infoTemplate, setInfoTemplate] = useState<ExerciseTemplate | null>(null);
  const [exercise, setExercise] = useState<CreateExercise>(() => createDefaultExercise());

  const { setNodeRef } = useDroppable({
    id: 'exercise-templates-sidebar',
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    let isMounted = true;

    async function loadTemplates() {
      setIsLoading(true);

      try {
        const response = await getExercises(
          locale,
          page,
          PAGE_SIZE,
          debouncedSearch || undefined,
          sourceTabToMine(sourceTab),
          getActiveFilter(selectedMuscle),
          getActiveFilter(selectedEquipment),
        );

        if (isMounted) {
          setTemplates(response.data.items ?? []);
          setTotalPages(response.data.total_pages ?? 1);
          setTotalItems(response.data.total_items ?? 0);
        }
      } catch (error) {
        console.error('Failed to load exercise templates:', error);
        if (isMounted) {
          toast.error(templatesLoadErrorMessage);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
          setInitialLoad(false);
        }
      }
    }

    loadTemplates();

    return () => {
      isMounted = false;
    };
  }, [
    debouncedSearch,
    locale,
    page,
    refreshKey,
    selectedEquipment,
    selectedMuscle,
    sourceTab,
    templatesLoadErrorMessage,
  ]);

  const handleSourceTabChange = (v: string) => {
    setSourceTab(v as SourceTab);
    setPage(1);
  };

  const handleMuscleChange = (v: string) => {
    setSelectedMuscle(v);
    setPage(1);
  };

  const handleEquipmentChange = (v: string) => {
    setSelectedEquipment(v);
    setPage(1);
  };

  const handleSubmit = async (data: CreateExercise) => {
    try {
      await createExercise(data, locale);
      toast(tShared('Success'), { description: tExercise('Exercise created successfully') });
      setIsDialogOpen(false);
      setExercise(createDefaultExercise());
      setPage(1);
      setRefreshKey((k) => k + 1);
    } catch (error: unknown) {
      console.error('Failed to create exercise template:', error);
      toast(tShared('Error'), { description: getErrorMessage(error) });
    }
  };

  const handleInfoClick = useCallback((template: ExerciseTemplate) => {
    setInfoTemplate(template);
  }, []);

  const handleCopyClick = useCallback((template: ExerciseTemplate) => {
    setExercise({
      name: template.name,
      description: template.description,
      link: template.link ?? '',
      modality: template.modality,
      primary_muscle_groups: template.primary_muscle_groups,
      secondary_muscle_groups: template.secondary_muscle_groups,
      equipments: template.equipments,
    });
    setIsCopyMode(true);
    setIsDialogOpen(true);
  }, []);

  return (
    <div ref={setNodeRef} className="flex flex-col h-full bg-background overflow-hidden">
      {/* Header */}
      <div className="p-4 shrink-0">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <h2 className="font-normal text-sm">{t('exercise_templates')}</h2>
            <span className="text-xs font-medium text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">
              {totalItems}
            </span>
          </div>
          <ExerciseDialog
            open={isDialogOpen}
            onOpenChange={(open) => {
              setIsDialogOpen(open);
              if (!open) {
                setIsCopyMode(false);
                setExercise(createDefaultExercise());
              }
            }}
            triggerLabel={tExercise('Add exercise')}
            triggerIcon={<Plus className="h-4 w-4" />}
            triggerVariant="default"
            triggerSize="sm"
            title={isCopyMode ? tExercise('Copy exercise') : tExercise('Create exercise')}
            description={
              isCopyMode
                ? tExercise('copy_exercise_description')
                : tExercise('Enter exercise details below')
            }
            submitLabel={tShared('Create')}
          >
            <ExerciseEditor
              value={exercise}
              onChange={(e) => setExercise(e as CreateExercise)}
              onSubmit={handleSubmit}
            />
          </ExerciseDialog>
        </div>
        <div className="relative mb-2">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t('search_exercises')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 text-sm"
          />
        </div>
        <div className="flex gap-2">
          <Select value={selectedMuscle} onValueChange={handleMuscleChange}>
            <SelectTrigger className="h-9 text-xs flex-1 min-w-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('all_muscles')}</SelectItem>
              {Object.values(MuscleGroup).map((muscle) => (
                <SelectItem key={muscle} value={muscle}>
                  {tShared(muscle)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedEquipment} onValueChange={handleEquipmentChange}>
            <SelectTrigger className="h-9 text-xs flex-1 min-w-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('all_equipment')}</SelectItem>
              {Object.values(Equipment).map((eq) => (
                <SelectItem key={eq} value={eq}>
                  {tShared(eq)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Tabs value={sourceTab} onValueChange={handleSourceTabChange} className="mt-2">
          <TabsList className="w-full h-8">
            <TabsTrigger value="all" className="flex-1 text-xs">
              {t('tab_all')}
            </TabsTrigger>
            <TabsTrigger value="system" className="flex-1 text-xs">
              {t('tab_system')}
            </TabsTrigger>
            <TabsTrigger value="mine" className="flex-1 text-xs">
              {t('tab_mine')}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Scrollable list */}
      <div
        className={cn(
          'flex-1 overflow-y-auto overflow-x-hidden scrollbar-thin px-3 pb-3 space-y-1.5 transition-opacity duration-150',
          isLoading && !initialLoad ? 'opacity-50' : 'opacity-100',
        )}
      >
        {initialLoad && isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : templates.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            {t('no_exercises_found')}
          </p>
        ) : (
          templates.map((template) => (
            <ExerciseTemplateCard
              key={template.id}
              template={template}
              onInfoClick={handleInfoClick}
              onCopyClick={handleCopyClick}
            />
          ))
        )}
      </div>

      {/* Pagination */}
      <div className="shrink-0 px-3 py-2 flex items-center justify-between gap-2 border-t border-border/40 bg-muted/20">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={page === 1 || isLoading}
          className="h-8 px-3 text-xs gap-1"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          {tShared('Previous')}
        </Button>
        <span className="text-xs text-muted-foreground font-normal">
          {page} / {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={page === totalPages || isLoading}
          className="h-8 px-3 text-xs gap-1"
        >
          {tShared('Next')}
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>

      {infoTemplate && (
        <ExerciseTemplateInfoModal
          template={infoTemplate}
          open={!!infoTemplate}
          onOpenChange={(open) => {
            if (!open) setInfoTemplate(null);
          }}
        />
      )}
    </div>
  );
}
