'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import Sidebar from '@/components/Sidebar';
import {
  Upload,
  ChevronDown,
  Trash2,
  FolderTree,
  Layers,
  ChevronRight,
  RefreshCw,
  Lock,
  Sparkles,
  ScanLine,
  X,
  Filter,
  Type,
  Image as ImageIcon,
  ChevronLeft,
  Info,
  Download,
  Copy,
  History,
  ZoomIn,
  ZoomOut,
  Check,
  Sliders,
  FileText,
  CalendarDays,
  Users,
  MinusCircle,
  CheckSquare,
  Plus,
  Pencil,
  Loader2,
  ArrowUpRight,
  Clock,
  Calendar,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// --- Types ---
type ChildProject = { id: string; name: string };
type SubProject = { id: string; name: string; children: ChildProject[] };
type Project = { id: string; name: string; subs: SubProject[] };

type ImageAsset = {
  id: number;
  url?: string;
  prompt: string;
  negativePrompt?: string;
  user: string;
  res: { w: number; h: number };
  createdAt: Date;
  subProjectId: string;
  projectId: string;
  childProjectId?: string;
  seed: number;
  step: number;
  model: string;
  cfg: number;
  timeTaken: string;
  deleted: boolean;
  loading?: boolean;
};

// --- Mock Data ---
const INITIAL_PROJECTS: Project[] = [
  {
    id: 'p1',
    name: 'Project Titan (Sci-Fi)',
    subs: [
      { id: 's1', name: 'Scene: Space Station', children: [] },
      { id: 's2', name: 'Char: Astronaut', children: [] },
    ],
  },
  {
    id: 'p2',
    name: 'Project Sakura (Anime)',
    subs: [{ id: 's3', name: 'Cut: PV_01', children: [] }],
  },
];

const MOCK_IMAGES: ImageAsset[] = [
  {
    id: 1,
    url: 'https://picsum.photos/seed/91/1920/1080',
    prompt: 'Cyberpunk city, neon lights',
    negativePrompt: 'low quality',
    user: 'Jason',
    res: { w: 1920, h: 1080 },
    createdAt: new Date('2023-11-30T10:30:00'),
    subProjectId: 's1',
    projectId: 'p1',
    seed: 847293,
    step: 30,
    model: '2xLabs',
    cfg: 7.0,
    timeTaken: '4.2s',
    deleted: false,
  },
  {
    id: 2,
    url: 'https://picsum.photos/seed/52/1024/1024',
    prompt: 'Android portrait',
    negativePrompt: 'ugly',
    user: 'Jason',
    res: { w: 1024, h: 1024 },
    createdAt: new Date('2023-11-30T10:15:00'),
    subProjectId: 's2',
    projectId: 'p1',
    seed: 123123,
    step: 25,
    model: '2xLabs',
    cfg: 7.0,
    timeTaken: '3.1s',
    deleted: false,
  },
  {
    id: 3,
    url: 'https://picsum.photos/seed/33/720/1280',
    prompt: 'Rainy alley',
    user: 'Alice',
    res: { w: 720, h: 1280 },
    createdAt: new Date('2023-11-29T14:20:00'),
    subProjectId: 's1',
    projectId: 'p1',
    seed: 555555,
    step: 20,
    model: '2xLabs',
    cfg: 7.0,
    timeTaken: '2.8s',
    deleted: false,
  },
];

// Helper
const formatDateFull = (date: Date) =>
  date.toISOString().replace('T', ' ').substring(0, 16);
const getDateGroup = (date: Date) => {
  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();
  if (isToday) {
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes();
    const halfHour = minutes < 30 ? '00' : '30';
    return `Today ${hours}:${halfHour}`;
  }
  return 'Past';
};

export default function MainPage() {
  const [currentTab, setCurrentTab] = useState('workspace');

  // Project State
  const [projects, setProjects] = useState<Project[]>(INITIAL_PROJECTS);
  const [trashProjects, setTrashProjects] = useState<Project[]>([]);

  // Selection & UI
  const [selectionType, setSelectionType] = useState<
    'project' | 'sub' | 'child'
  >('project');
  const [curProj, setCurProj] = useState(INITIAL_PROJECTS[0]);
  const [curSub, setCurSub] = useState<SubProject | null>(null);
  const [curChild, setCurChild] = useState<any | null>(null);

  // Menus
  const [isProjMenuOpen, setIsProjMenuOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [expandedProjIds, setExpandedProjIds] = useState<string[]>(['p1']);
  const [expandedSubIds, setExpandedSubIds] = useState<string[]>([]);
  const [modalType, setModalType] = useState<
    | 'none'
    | 'deleteFiles'
    | 'deleteProject'
    | 'deleteSub'
    | 'deleteChild'
    | 'emptyTrash'
    | 'renameProject'
    | 'renameSub'
    | 'renameChild'
    | 'newSub'
    | 'newChild'
  >('none');
  const [targetId, setTargetId] = useState<string | null>(null);
  const [targetSubId, setTargetSubId] = useState<string | null>(null);
  const [targetChildId, setTargetChildId] = useState<string | null>(null);
  const [inputVal, setInputVal] = useState('');

  // Generation
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [shakeInput, setShakeInput] = useState(false);

  // Filter
  const [filterMode, setFilterMode] = useState<'main' | 'date' | 'user'>(
    'main'
  );
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [selectedDateFilter, setSelectedDateFilter] = useState<string | null>(
    null
  );
  const [selectedUserFilter, setSelectedUserFilter] = useState<string | null>(
    null
  );

  // Data
  const [images, setImages] = useState(MOCK_IMAGES);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [lightboxImgId, setLightboxImgId] = useState<number | null>(null);
  const [isInfoPanelOpen, setIsInfoPanelOpen] = useState(true); // Fix #1: Default true (Open)

  // Lightbox
  const [zoomLevel, setZoomLevel] = useState(1);
  const [panPos, setPanPos] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  // Marquee
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectionBox, setSelectionBox] = useState<{
    start: { x: number; y: number };
    current: { x: number; y: number };
  } | null>(null);

  // Params
  const [genMode, setGenMode] = useState<'txt2img' | 'img2img'>('txt2img');
  const [fixedPrompt, setFixedPrompt] = useState('');
  const [contentPrompt, setContentPrompt] = useState('');
  const [params, setParams] = useState({
    width: 1024,
    height: 1024,
    batchSize: 1,
    seed: -1,
    denoise: 0.75,
  });
  const [isFixedSeed, setIsFixedSeed] = useState(false);
  const [taggerImage, setTaggerImage] = useState<string | null>(null);

  // Refs
  const mainContentRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const fixedPromptRef = useRef<HTMLTextAreaElement>(null);
  const contentPromptRef = useRef<HTMLTextAreaElement>(null);
  const galleryRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  // Filter Logic
  let visibleImages = images.filter((img) =>
    currentTab === 'trash' ? img.deleted : !img.deleted
  );
  if (!trashProjects.find((p) => p.id === curProj?.id)) {
    visibleImages = visibleImages.filter((img) => {
      if (selectionType === 'project') return img.projectId === curProj.id;
      if (selectionType === 'sub' && curSub)
        return img.subProjectId === curSub.id;
      if (selectionType === 'child' && curChild)
        return img.childProjectId === curChild.id;
      return false;
    });
  } else if (currentTab !== 'trash') visibleImages = [];
  if (selectedUserFilter)
    visibleImages = visibleImages.filter(
      (img) => img.user === selectedUserFilter
    );
  if (selectedDateFilter)
    visibleImages = visibleImages.filter((img) => {
      const d = img.createdAt;
      return (
        `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` ===
        selectedDateFilter
      );
    });
  visibleImages.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  const activeLightboxImg = lightboxImgId
    ? visibleImages.find((i) => i.id === lightboxImgId)
    : null;

  // Auto-grow
  const adjustHeight = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(Math.max(el.scrollHeight, 100), 400)}px`;
  };
  useEffect(() => {
    adjustHeight(fixedPromptRef.current);
  }, [fixedPrompt]);
  useEffect(() => {
    adjustHeight(contentPromptRef.current);
  }, [contentPrompt]);

  // Generation
  const handleGenerate = () => {
    if (!contentPrompt.trim()) {
      setShakeInput(true);
      setTimeout(() => setShakeInput(false), 500);
      contentPromptRef.current?.focus();
      return;
    }
    setIsGenerating(true);
    setProgress(0);
    const newItems: ImageAsset[] = Array.from({ length: params.batchSize }).map(
      (_, i) => ({
        id: Date.now() + i,
        url: '',
        prompt: contentPrompt,
        user: 'Me',
        res: { w: params.width, h: params.height },
        createdAt: new Date(),
        subProjectId: curSub?.id || '',
        projectId: curProj.id,
        childProjectId: curChild?.id || '',
        seed: isFixedSeed ? params.seed : Math.floor(Math.random() * 100000),
        step: 30,
        model: '2xLabs',
        cfg: 7.0,
        timeTaken: '3.5s',
        deleted: false,
        loading: true,
      })
    );
    setImages((prev) => [...newItems, ...prev]);
    let p = 0;
    const interval = setInterval(() => {
      p += 10;
      setProgress(p);
      if (p >= 100) {
        clearInterval(interval);
        finishGeneration(newItems.map((i) => i.id));
      }
    }, 300);
  };
  const finishGeneration = (ids: number[]) => {
    setImages((prev) =>
      prev.map((img) => {
        if (ids.includes(img.id))
          return {
            ...img,
            loading: false,
            url: `https://picsum.photos/seed/${img.id}/${params.width}/${params.height}`,
          };
        return img;
      })
    );
    setIsGenerating(false);
    setProgress(0);
  };

  // Actions...
  const createProject = () => {
    const newProj = { id: `p${Date.now()}`, name: 'New Project', subs: [] };
    setProjects([newProj, ...projects]);
    setCurProj(newProj);
    setIsProjMenuOpen(false);
  };
  const confirmDeleteProject = (e: React.MouseEvent, pid: string) => {
    e.stopPropagation();
    setTargetId(pid);
    setModalType('deleteProject');
    setIsProjMenuOpen(false);
  };
  const executeDeleteProject = () => {
    if (!targetId) return;
    const projToDelete = projects.find((p) => p.id === targetId);
    if (projToDelete) {
      setTrashProjects([...trashProjects, projToDelete]);
      const remaining = projects.filter((p) => p.id !== targetId);
      setProjects(remaining);
      if (curProj.id === targetId && remaining.length > 0) {
        setCurProj(remaining[0]);
        setCurSub(null);
        setCurChild(null);
        setSelectionType('project');
      }
    }
    setModalType('none');
    setTargetId(null);
  };
  const startRenameProject = (
    e: React.MouseEvent,
    pid: string,
    currentName: string
  ) => {
    e.stopPropagation();
    setTargetId(pid);
    setInputVal(currentName);
    setModalType('renameProject');
    setIsProjMenuOpen(false);
  };
  const executeRenameProject = () => {
    if (!targetId) return;
    setProjects(
      projects.map((p) => (p.id === targetId ? { ...p, name: inputVal } : p))
    );
    setModalType('none');
    setTargetId(null);
  };
  const startAddSub = (e: React.MouseEvent, pid: string) => {
    e.stopPropagation();
    setTargetId(pid);
    setInputVal('');
    setModalType('newSub');
    setIsProjMenuOpen(false);
  };
  const executeAddSub = () => {
    if (!targetId) return;
    const newSub = {
      id: `s${Date.now()}`,
      name: inputVal || 'New Sub',
      children: [],
    };
    setProjects(
      projects.map((p) =>
        p.id === targetId ? { ...p, subs: [...p.subs, newSub] } : p
      )
    );
    setModalType('none');
    setTargetId(null);
  };
  const startRenameSub = (
    e: React.MouseEvent,
    pid: string,
    sid: string,
    currentName: string
  ) => {
    e.stopPropagation();
    setTargetId(pid);
    setTargetSubId(sid);
    setInputVal(currentName);
    setModalType('renameSub');
    setIsProjMenuOpen(false);
  };
  const executeRenameSub = () => {
    if (!targetId || !targetSubId) return;
    setProjects(
      projects.map((p) =>
        p.id === targetId
          ? {
              ...p,
              subs: p.subs.map((s) =>
                s.id === targetSubId ? { ...s, name: inputVal } : s
              ),
            }
          : p
      )
    );
    setModalType('none');
    setTargetId(null);
    setTargetSubId(null);
  };
  const confirmDeleteSub = (e: React.MouseEvent, pid: string, sid: string) => {
    e.stopPropagation();
    setTargetId(pid);
    setTargetSubId(sid);
    setModalType('deleteSub');
    setIsProjMenuOpen(false);
  };
  const executeDeleteSub = () => {
    if (!targetId || !targetSubId) return;
    setProjects(
      projects.map((p) =>
        p.id === targetId
          ? { ...p, subs: p.subs.filter((s) => s.id !== targetSubId) }
          : p
      )
    );
    if (curSub?.id === targetSubId) {
      setCurSub(null);
      setCurChild(null);
      setSelectionType('project');
    }
    setModalType('none');
    setTargetId(null);
    setTargetSubId(null);
  };

  const startAddChild = (e: React.MouseEvent, pid: string, sid: string) => {
    e.stopPropagation();
    setTargetId(pid);
    setTargetSubId(sid);
    setInputVal('');
    setModalType('newChild');
    setIsProjMenuOpen(false);
  };
  // Fix #3: Added check for undefined children array
  const executeAddChild = () => {
    if (!targetId || !targetSubId) return;
    const newChild = { id: `c${Date.now()}`, name: inputVal || 'New Child' };
    setProjects(
      projects.map((p) =>
        p.id === targetId
          ? {
              ...p,
              subs: p.subs.map((s) =>
                s.id === targetSubId
                  ? { ...s, children: [...(s.children || []), newChild] }
                  : s
              ),
            }
          : p
      )
    );
    setModalType('none');
    setTargetId(null);
    setTargetSubId(null);
  };

  const startRenameChild = (
    e: React.MouseEvent,
    pid: string,
    sid: string,
    cid: string,
    cName: string
  ) => {
    e.stopPropagation();
    setTargetId(pid);
    setTargetSubId(sid);
    setTargetChildId(cid);
    setInputVal(cName);
    setModalType('renameChild');
    setIsProjMenuOpen(false);
  };
  const executeRenameChild = () => {
    if (!targetId || !targetSubId || !targetChildId) return;
    setProjects(
      projects.map((p) =>
        p.id === targetId
          ? {
              ...p,
              subs: p.subs.map((s) =>
                s.id === targetSubId
                  ? {
                      ...s,
                      children: s.children.map((c) =>
                        c.id === targetChildId ? { ...c, name: inputVal } : c
                      ),
                    }
                  : s
              ),
            }
          : p
      )
    );
    setModalType('none');
    setTargetId(null);
    setTargetSubId(null);
    setTargetChildId(null);
  };
  const confirmDeleteChild = (
    e: React.MouseEvent,
    pid: string,
    sid: string,
    cid: string
  ) => {
    e.stopPropagation();
    setTargetId(pid);
    setTargetSubId(sid);
    setTargetChildId(cid);
    setModalType('deleteChild');
    setIsProjMenuOpen(false);
  };
  const executeDeleteChild = () => {
    if (!targetId || !targetSubId || !targetChildId) return;
    setProjects(
      projects.map((p) =>
        p.id === targetId
          ? {
              ...p,
              subs: p.subs.map((s) =>
                s.id === targetSubId
                  ? {
                      ...s,
                      children: s.children.filter(
                        (c) => c.id !== targetChildId
                      ),
                    }
                  : s
              ),
            }
          : p
      )
    );
    if (curChild?.id === targetChildId) {
      setCurChild(null);
      setSelectionType('sub');
    }
    setModalType('none');
    setTargetId(null);
    setTargetSubId(null);
    setTargetChildId(null);
  };
  const restoreProject = (pid: string) => {
    const proj = trashProjects.find((p) => p.id === pid);
    if (proj) {
      setProjects([...projects, proj]);
      setTrashProjects(trashProjects.filter((p) => p.id !== pid));
    }
  };
  const emptyTrash = () => {
    if (trashProjects.length > 0 || images.some((i) => i.deleted))
      setModalType('emptyTrash');
  };
  const executeEmptyTrash = () => {
    setTrashProjects([]);
    setImages(images.filter((i) => !i.deleted));
    setModalType('none');
  };

  // Fix #2: Handle Recreate - Ensure tab switch and focus
  const handleRecreate = (img: ImageAsset) => {
    setCurrentTab('workspace'); // Ensure we are on the workspace tab
    setFixedPrompt(img.prompt);
    setContentPrompt('');
    setParams({
      ...params,
      width: img.res.w,
      height: img.res.h,
      seed: img.seed,
    });
    setIsFixedSeed(true);
    setLightboxImgId(null); // Close lightbox immediately
    setTimeout(() => {
      // Focus on the fixed prompt to bring attention to the bottom bar
      fixedPromptRef.current?.focus();
    }, 100);
  };

  const handleBatchAction = (action: 'delete' | 'restore' | 'permanent') => {
    if (action === 'permanent' && modalType === 'none') {
      setModalType('deleteFiles');
      return;
    }
    setImages((prev) =>
      prev
        .map((img) => {
          if (!selectedIds.includes(img.id)) return img;
          if (action === 'delete') return { ...img, deleted: true };
          if (action === 'restore') return { ...img, deleted: false };
          return img;
        })
        .filter(
          (img) => action !== 'permanent' || !selectedIds.includes(img.id)
        )
    );
    setSelectedIds([]);
    setModalType('none');
  };
  const copyPrompt = (text: string) => {
    navigator.clipboard.writeText(text);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  // Fix #2: Use Image - Ensure tab switch and scroll/focus
  const useImage = (url: string) => {
    setCurrentTab('workspace'); // Force workspace tab
    setTaggerImage(url);
    setGenMode('img2img');
    setLightboxImgId(null); // Close lightbox
    // No explicit setIsInfoPanelOpen(false) here, allowing user preference to persist or default open
    setTimeout(() => {
      // Focus to bring bottom bar into view if needed
      contentPromptRef.current?.focus();
    }, 100);
  };

  const downloadImage = async (url: string, id: number) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `image_${id}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (e) {
      window.open(url, '_blank');
    }
  };

  // Gallery Inputs
  const handleGalleryMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.image-item')) return;
    const r = galleryRef.current?.getBoundingClientRect();
    if (!r) return;
    setIsSelecting(true);
    const sx = e.clientX - r.left + galleryRef.current!.scrollLeft;
    const sy = e.clientY - r.top + galleryRef.current!.scrollTop;
    setSelectionBox({ start: { x: sx, y: sy }, current: { x: sx, y: sy } });
    if (!e.shiftKey && !e.ctrlKey) setSelectedIds([]);
  };
  const handleGalleryMouseMove = (e: React.MouseEvent) => {
    if (!isSelecting || !selectionBox || !galleryRef.current) return;
    const r = galleryRef.current.getBoundingClientRect();
    setSelectionBox({
      ...selectionBox,
      current: {
        x: e.clientX - r.left + galleryRef.current.scrollLeft,
        y: e.clientY - r.top + galleryRef.current.scrollTop,
      },
    });
  };
  const handleGalleryMouseUp = () => {
    if (!isSelecting || !selectionBox || !galleryRef.current) {
      setIsSelecting(false);
      setSelectionBox(null);
      return;
    }
    const l = Math.min(selectionBox.start.x, selectionBox.current.x);
    const t = Math.min(selectionBox.start.y, selectionBox.current.y);
    const w = Math.abs(selectionBox.current.x - selectionBox.start.x);
    const h = Math.abs(selectionBox.current.y - selectionBox.start.y);
    const newSelectedIds = new Set(selectedIds);
    itemRefs.current.forEach((el, id) => {
      const elL = el.offsetLeft;
      const elT = el.offsetTop;
      const elW = el.offsetWidth;
      const elH = el.offsetHeight;
      if (l < elL + elW && l + w > elL && t < elT + elH && t + h > elT)
        newSelectedIds.add(id);
    });
    setSelectedIds(Array.from(newSelectedIds));
    setIsSelecting(false);
    setSelectionBox(null);
  };
  const navigateImage = useCallback(
    (direction: 'next' | 'prev') => {
      if (!lightboxImgId) return;
      const idx = visibleImages.findIndex((i) => i.id === lightboxImgId);
      if (idx === -1) return;
      if (direction === 'prev' && idx > 0) {
        setLightboxImgId(visibleImages[idx - 1].id);
        setZoomLevel(1);
        setPanPos({ x: 0, y: 0 });
      }
      if (direction === 'next' && idx < visibleImages.length - 1) {
        setLightboxImgId(visibleImages[idx + 1].id);
        setZoomLevel(1);
        setPanPos({ x: 0, y: 0 });
      }
    },
    [lightboxImgId, visibleImages]
  );
  const daysInMonth = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  const generateCalendarDays = () => {
    const days = [];
    const total = daysInMonth(calendarDate);
    const start = firstDayOfMonth(calendarDate);
    for (let i = 0; i < start; i++) days.push(null);
    for (let i = 1; i <= total; i++) days.push(i);
    return days;
  };
  const handleWheel = (e: React.WheelEvent) => {
    e.stopPropagation();
    setZoomLevel((p) => Math.min(Math.max(p + e.deltaY * -0.001, 1), 5));
  };
  const handleMouseDown = (e: React.MouseEvent) => {
    if (zoomLevel > 1) {
      setIsDragging(true);
      dragStartRef.current = {
        x: e.clientX - panPos.x,
        y: e.clientY - panPos.y,
      };
    }
  };
  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging && dragStartRef.current) {
      e.preventDefault();
      setPanPos({
        x: e.clientX - dragStartRef.current.x,
        y: e.clientY - dragStartRef.current.y,
      });
    }
  };
  const handleMouseUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!lightboxImgId) return;
      if (e.key === 'ArrowLeft') navigateImage('prev');
      if (e.key === 'ArrowRight') navigateImage('next');
      if (e.key === 'Escape') setLightboxImgId(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxImgId, navigateImage]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#09090b] text-zinc-100 font-sans selection:bg-white/20">
      <style
        jsx
        global
      >{`input[type=number]::-webkit-inner-spin-button,input[type=number]::-webkit-outer-spin-button{-webkit-appearance:none;margin:0;}input[type=number]{-moz-appearance:textfield;}`}</style>
      <Sidebar
        currentTab={currentTab}
        onTabChange={(t) => {
          setCurrentTab(t);
          setSelectedIds([]);
        }}
      />
      <main
        className="flex-1 flex flex-col relative min-w-0"
        ref={mainContentRef}
      >
        <header
          className={cn(
            'h-14 flex-shrink-0 border-b flex items-center justify-between px-4 z-20 transition-colors',
            selectedIds.length > 0
              ? 'bg-indigo-950/30 border-indigo-500/30'
              : 'bg-[#09090b] border-white/5'
          )}
        >
          {selectedIds.length > 0 ? (
            <>
              <div className="flex items-center gap-4">
                <div className="flex items-center justify-center h-6 min-w-[24px] px-2 rounded-full bg-indigo-500 text-white text-xs font-medium">
                  {selectedIds.length}
                </div>
                <span className="text-sm font-normal text-white">Selected</span>
                <button
                  onClick={() => setSelectedIds(visibleImages.map((i) => i.id))}
                  className="ml-2 text-xs text-indigo-300 hover:text-white uppercase font-bold tracking-wider"
                >
                  Select All
                </button>
                <button
                  onClick={() => setSelectedIds([])}
                  className="ml-4 text-xs text-zinc-400 hover:text-white uppercase tracking-wider"
                >
                  Cancel
                </button>
              </div>
              <div className="flex items-center gap-2">
                {currentTab === 'trash' ? (
                  <>
                    <button
                      onClick={() => handleBatchAction('restore')}
                      className="h-8 px-4 bg-white text-black rounded-sm hover:bg-zinc-200 text-xs"
                    >
                      Restore
                    </button>
                    <button
                      onClick={() => handleBatchAction('permanent')}
                      className="h-8 px-4 bg-red-500/20 text-red-300 border border-red-500/30 rounded-sm hover:bg-red-500 hover:text-white text-xs"
                    >
                      Delete Forever
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => handleBatchAction('delete')}
                    className="h-8 px-4 bg-red-500 text-white rounded-sm hover:bg-red-600 text-xs flex items-center gap-2"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="relative">
                <button
                  onClick={() => setIsProjMenuOpen(!isProjMenuOpen)}
                  className="flex items-center gap-2 text-xs hover:bg-zinc-900 px-3 py-1.5 rounded-md border border-transparent hover:border-zinc-800 transition-all group"
                >
                  <FolderTree className="h-3.5 w-3.5 text-zinc-500 group-hover:text-white transition-colors" />
                  <div className="flex flex-col items-start leading-none gap-0.5">
                    <span className="text-[10px] text-zinc-500 uppercase tracking-wider">
                      Project
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-white font-medium">
                        {curProj.name}
                      </span>
                      {curSub && (
                        <>
                          <ChevronRight className="h-3 w-3 text-zinc-600" />
                          <span className="text-zinc-300">{curSub.name}</span>
                        </>
                      )}
                      {curChild && (
                        <>
                          <ChevronRight className="h-3 w-3 text-zinc-600" />
                          <span className="text-zinc-300">{curChild.name}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <ChevronDown className="h-3 w-3 text-zinc-500 ml-2" />
                </button>
                {isProjMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setIsProjMenuOpen(false)}
                    />
                    <div className="absolute top-full left-0 mt-2 w-80 bg-[#18181b] border border-zinc-700/50 rounded-lg shadow-2xl p-1 z-50">
                      <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
                        {projects.map((p) => (
                          <div key={p.id} className="mb-1">
                            <div className="flex items-center justify-between px-2 py-1.5 rounded-md hover:bg-zinc-900 cursor-pointer group/item">
                              <button
                                onClick={() => {
                                  setCurProj(p);
                                  setCurSub(null);
                                  setCurChild(null);
                                  setSelectionType('project');
                                  setIsProjMenuOpen(false);
                                }}
                                className="flex-1 text-left text-xs text-zinc-300 hover:text-white uppercase tracking-wide truncate"
                              >
                                {p.name}
                              </button>
                              <div className="flex items-center gap-1 opacity-0 group-hover/item:opacity-100 transition-opacity">
                                <button
                                  onClick={(e) =>
                                    startRenameProject(e, p.id, p.name)
                                  }
                                  className="p-1 text-zinc-500 hover:text-white"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                                <button
                                  onClick={(e) => confirmDeleteProject(e, p.id)}
                                  className="p-1 text-zinc-500 hover:text-red-400"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                                <button
                                  onClick={(e) => startAddSub(e, p.id)}
                                  className="p-1 text-zinc-500 hover:text-white"
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setExpandedProjIds((prev) =>
                                      prev.includes(p.id)
                                        ? prev.filter((i) => i !== p.id)
                                        : [...prev, p.id]
                                    );
                                  }}
                                  className="p-1"
                                >
                                  <ChevronDown className="h-3 w-3 text-zinc-500" />
                                </button>
                              </div>
                            </div>
                            {expandedProjIds.includes(p.id) && (
                              <div className="ml-2 pl-2 border-l border-zinc-800 space-y-0.5 my-1">
                                {p.subs.map((s) => (
                                  <div key={s.id}>
                                    <div className="flex items-center justify-between group/sub">
                                      <button
                                        onClick={() => {
                                          setCurProj(p);
                                          setCurSub(s);
                                          setCurChild(null);
                                          setSelectionType('sub');
                                          setIsProjMenuOpen(false);
                                        }}
                                        className="flex-1 text-left px-3 py-2 text-xs rounded-md text-zinc-500 hover:text-white hover:bg-zinc-800/50 flex items-center gap-2"
                                      >
                                        <Layers className="h-3 w-3 opacity-70" />{' '}
                                        {s.name}
                                      </button>
                                      <div className="flex items-center opacity-0 group-hover/sub:opacity-100 transition-opacity mr-2">
                                        <button
                                          onClick={(e) =>
                                            startRenameSub(
                                              e,
                                              p.id,
                                              s.id,
                                              s.name
                                            )
                                          }
                                          className="p-1 text-zinc-600 hover:text-white"
                                        >
                                          <Pencil className="h-3 w-3" />
                                        </button>
                                        <button
                                          onClick={(e) =>
                                            confirmDeleteSub(e, p.id, s.id)
                                          }
                                          className="p-1 text-zinc-600 hover:text-red-400"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </button>
                                        <button
                                          onClick={(e) =>
                                            startAddChild(e, p.id, s.id)
                                          }
                                          className="p-1 text-zinc-600 hover:text-white"
                                        >
                                          <Plus className="h-3 w-3" />
                                        </button>
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setExpandedSubIds((prev) =>
                                              prev.includes(s.id)
                                                ? prev.filter((i) => i !== s.id)
                                                : [...prev, s.id]
                                            );
                                          }}
                                          className="p-1 text-zinc-600"
                                        >
                                          <ChevronDown
                                            className={cn(
                                              'h-3 w-3 transition-transform',
                                              expandedSubIds.includes(s.id) &&
                                                'rotate-180'
                                            )}
                                          />
                                        </button>
                                      </div>
                                    </div>
                                    {expandedSubIds.includes(s.id) && (
                                      <div className="ml-4 pl-2 border-l border-zinc-800 space-y-0.5 my-1">
                                        {s.children?.map((c) => (
                                          <div
                                            key={c.id}
                                            className="flex items-center justify-between group/child"
                                          >
                                            <button
                                              onClick={() => {
                                                setCurProj(p);
                                                setCurSub(s);
                                                setCurChild(c);
                                                setSelectionType('child');
                                                setIsProjMenuOpen(false);
                                              }}
                                              className="flex-1 text-left px-3 py-1.5 text-xs rounded-md text-zinc-600 hover:text-white hover:bg-zinc-800/50 flex items-center gap-2"
                                            >
                                              <span className="w-1 h-1 bg-zinc-600 rounded-full" />{' '}
                                              {c.name}
                                            </button>
                                            <div className="flex items-center opacity-0 group-hover/child:opacity-100 transition-opacity mr-2">
                                              <button
                                                onClick={(e) =>
                                                  startRenameChild(
                                                    e,
                                                    p.id,
                                                    s.id,
                                                    c.id,
                                                    c.name
                                                  )
                                                }
                                                className="p-1 text-zinc-600 hover:text-white"
                                              >
                                                <Pencil className="h-3 w-3" />
                                              </button>
                                              <button
                                                onClick={(e) =>
                                                  confirmDeleteChild(
                                                    e,
                                                    p.id,
                                                    s.id,
                                                    c.id
                                                  )
                                                }
                                                className="p-1 text-zinc-600 hover:text-red-400"
                                              >
                                                <Trash2 className="h-3 w-3" />
                                              </button>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                      <div className="border-t border-white/5 pt-1 mt-1">
                        <button
                          onClick={createProject}
                          className="w-full flex items-center justify-center gap-2 py-2 text-xs text-zinc-400 hover:text-white hover:bg-zinc-800 rounded transition-colors"
                        >
                          <Plus className="h-3.5 w-3.5" /> New Project
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
              <div className="flex items-center gap-3 relative">
                <button
                  onClick={() => setIsFilterOpen(!isFilterOpen)}
                  className={cn(
                    'h-8 w-8 flex items-center justify-center rounded-md border border-transparent transition-all',
                    isFilterOpen
                      ? 'bg-white text-black'
                      : 'hover:bg-zinc-900 text-zinc-400 hover:text-white'
                  )}
                >
                  <Filter className="h-4 w-4" />
                </button>
                {isFilterOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => {
                        setIsFilterOpen(false);
                        setFilterMode('main');
                      }}
                    />
                    <div className="absolute top-full right-0 mt-2 w-64 bg-[#18181b] border border-zinc-800 rounded-lg shadow-xl p-3 z-50">
                      {filterMode === 'main' ? (
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] font-bold text-zinc-500 uppercase px-2 mb-1">
                            Filter By
                          </span>
                          <button
                            onClick={() => setFilterMode('date')}
                            className={cn(
                              'w-full text-left text-xs py-2 px-2 rounded flex items-center justify-between group',
                              selectedDateFilter
                                ? 'bg-indigo-500/10 text-indigo-300'
                                : 'hover:bg-zinc-900 text-zinc-300'
                            )}
                          >
                            <span className="flex items-center gap-2">
                              <CalendarDays className="h-3.5 w-3.5" /> Date
                            </span>
                            {selectedDateFilter ? (
                              <span className="text-[10px]">
                                {selectedDateFilter}
                              </span>
                            ) : (
                              <ChevronRight className="h-3 w-3 opacity-50" />
                            )}
                          </button>
                          <button
                            onClick={() => setFilterMode('user')}
                            className={cn(
                              'w-full text-left text-xs py-2 px-2 rounded flex items-center justify-between group',
                              selectedUserFilter
                                ? 'bg-indigo-500/10 text-indigo-300'
                                : 'hover:bg-zinc-900 text-zinc-300'
                            )}
                          >
                            <span className="flex items-center gap-2">
                              <Users className="h-3.5 w-3.5" /> Author
                            </span>
                            {selectedUserFilter ? (
                              <span className="text-[10px]">
                                {selectedUserFilter}
                              </span>
                            ) : (
                              <ChevronRight className="h-3 w-3 opacity-50" />
                            )}
                          </button>
                          {(selectedDateFilter || selectedUserFilter) && (
                            <button
                              onClick={() => {
                                setSelectedDateFilter(null);
                                setSelectedUserFilter(null);
                              }}
                              className="mt-2 text-[10px] text-zinc-500 hover:text-red-400 w-full text-center py-1"
                            >
                              Clear Filters
                            </button>
                          )}
                        </div>
                      ) : filterMode === 'date' ? (
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center justify-between px-1">
                            <button
                              onClick={() => setFilterMode('main')}
                              className="flex items-center gap-1 text-[10px] text-zinc-500 hover:text-white"
                            >
                              <ChevronLeft className="h-3 w-3" /> Back
                            </button>
                            <div className="flex items-center gap-2 text-xs font-bold text-white">
                              <button
                                onClick={() =>
                                  setCalendarDate(
                                    new Date(
                                      calendarDate.getFullYear(),
                                      calendarDate.getMonth() - 1,
                                      1
                                    )
                                  )
                                }
                                className="hover:text-zinc-400"
                              >
                                <ChevronLeft className="h-3 w-3" />
                              </button>
                              <span>
                                {calendarDate.toLocaleString('default', {
                                  month: 'short',
                                  year: 'numeric',
                                })}
                              </span>
                              <button
                                onClick={() =>
                                  setCalendarDate(
                                    new Date(
                                      calendarDate.getFullYear(),
                                      calendarDate.getMonth() + 1,
                                      1
                                    )
                                  )
                                }
                                className="hover:text-zinc-400"
                              >
                                <ChevronRight className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                          <div className="grid grid-cols-7 gap-1 text-center">
                            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d) => (
                              <span
                                key={d}
                                className="text-[9px] text-zinc-600"
                              >
                                {d}
                              </span>
                            ))}
                            {generateCalendarDays().map((d, i) => (
                              <button
                                key={i}
                                disabled={!d}
                                onClick={() => {
                                  if (d) {
                                    setSelectedDateFilter(
                                      `${calendarDate.getFullYear()}-${
                                        calendarDate.getMonth() + 1
                                      }-${d}`
                                    );
                                    setFilterMode('main');
                                  }
                                }}
                                className={cn(
                                  'aspect-square flex items-center justify-center text-[10px] rounded',
                                  !d
                                    ? 'invisible'
                                    : 'hover:bg-zinc-800 text-zinc-400',
                                  d &&
                                    selectedDateFilter ===
                                      `${calendarDate.getFullYear()}-${
                                        calendarDate.getMonth() + 1
                                      }-${d}` &&
                                    'bg-indigo-500 text-white hover:bg-indigo-600'
                                )}
                              >
                                {d}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-1">
                          <button
                            onClick={() => setFilterMode('main')}
                            className="flex items-center gap-1 text-[10px] text-zinc-500 hover:text-white mb-1"
                          >
                            <ChevronLeft className="h-3 w-3" /> Back
                          </button>
                          {['Jason', 'Alice', 'Admin'].map((u) => (
                            <button
                              key={u}
                              onClick={() => {
                                setSelectedUserFilter(u);
                                setFilterMode('main');
                              }}
                              className="w-full text-left text-xs py-1.5 px-2 hover:bg-zinc-900 rounded text-zinc-300 flex items-center gap-2"
                            >
                              <div className="w-4 h-4 rounded-full bg-zinc-700 flex items-center justify-center text-[8px]">
                                {u[0]}
                              </div>{' '}
                              {u}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </header>

        {currentTab === 'trash' && (
          <div className="h-8 bg-red-900/10 border-b border-red-900/20 flex items-center justify-between px-4">
            <span className="text-[10px] text-red-400 flex items-center gap-2">
              <Trash2 className="h-3 w-3" /> Trash ({trashProjects.length}{' '}
              projects, {images.filter((i) => i.deleted).length} images)
            </span>
            <button
              onClick={emptyTrash}
              className="text-[10px] text-red-400 hover:text-red-200 font-bold uppercase tracking-wider"
            >
              Empty Trash
            </button>
          </div>
        )}
        {currentTab === 'trash' && trashProjects.length > 0 && (
          <div className="p-4 border-b border-white/5">
            <h3 className="text-xs font-bold text-zinc-500 mb-2 uppercase">
              Deleted Projects
            </h3>
            <div className="grid grid-cols-4 gap-2">
              {trashProjects.map((p) => (
                <div
                  key={p.id}
                  className="bg-zinc-900 border border-red-900/30 rounded p-2 flex items-center justify-between"
                >
                  <span className="text-xs text-zinc-400">{p.name}</span>
                  <button
                    onClick={() => restoreProject(p.id)}
                    className="text-[10px] text-indigo-400 hover:text-indigo-300"
                  >
                    Restore
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div
          className="flex-1 overflow-y-auto p-4 scroll-smooth relative"
          ref={galleryRef}
          onMouseDown={handleGalleryMouseDown}
          onMouseMove={handleGalleryMouseMove}
          onMouseUp={handleGalleryMouseUp}
        >
          {isSelecting && selectionBox && (
            <div
              className="absolute border border-red-500 bg-red-500/20 z-50 pointer-events-none"
              style={{
                left: Math.min(selectionBox.start.x, selectionBox.current.x),
                top: Math.min(selectionBox.start.y, selectionBox.current.y),
                width: Math.abs(selectionBox.current.x - selectionBox.start.x),
                height: Math.abs(selectionBox.current.y - selectionBox.start.y),
              }}
            />
          )}
          {['Today', 'Past'].map((dateGroupKey) => {
            const timeGroups =
              dateGroupKey === 'Today'
                ? Array.from(
                    new Set(
                      visibleImages
                        .filter((img) =>
                          getDateGroup(img.createdAt).startsWith('Today')
                        )
                        .map((img) => getDateGroup(img.createdAt))
                    )
                  )
                : ['Past'];
            return timeGroups.map((timeGroup) => {
              const groupImages = visibleImages.filter((img) =>
                dateGroupKey === 'Today'
                  ? getDateGroup(img.createdAt) === timeGroup
                  : getDateGroup(img.createdAt) === 'Past'
              );
              if (groupImages.length === 0) return null;
              return (
                <div key={timeGroup} className="mb-8 pointer-events-none">
                  <div className="bg-[#09090b]/95 backdrop-blur py-3 mb-2 border-b border-white/5 flex justify-between items-center pr-2 pointer-events-auto">
                    <div className="flex items-center gap-3">
                      <h3 className="text-[11px] text-zinc-400 uppercase tracking-widest pl-1">
                        {timeGroup}
                      </h3>
                      <button
                        onClick={() => {
                          const ids = groupImages.map((i) => i.id);
                          const allSelected = ids.every((id) =>
                            selectedIds.includes(id)
                          );
                          setSelectedIds((prev) =>
                            allSelected
                              ? prev.filter((id) => !ids.includes(id))
                              : Array.from(new Set([...prev, ...ids]))
                          );
                        }}
                        className={cn(
                          'p-1 transition-colors',
                          groupImages.every((i) => selectedIds.includes(i.id))
                            ? 'text-white'
                            : 'text-zinc-600 hover:text-zinc-400'
                        )}
                      >
                        <CheckSquare className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="text-[10px] text-zinc-600 font-mono">
                      {formatDateFull(new Date())}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 pointer-events-auto">
                    {groupImages.map((img) => {
                      const isSelected = selectedIds.includes(img.id);
                      return (
                        <div
                          key={img.id}
                          ref={(el) => {
                            if (el) itemRefs.current.set(img.id, el);
                          }}
                          onClick={() => {
                            if (
                              currentTab === 'trash' ||
                              selectedIds.length > 0
                            ) {
                              setSelectedIds((prev) =>
                                prev.includes(img.id)
                                  ? prev.filter((i) => i !== img.id)
                                  : [...prev, img.id]
                              );
                            } else {
                              setLightboxImgId(img.id);
                              setZoomLevel(1);
                              setPanPos({ x: 0, y: 0 });
                            }
                          }}
                          className={cn(
                            'image-item group relative aspect-square bg-[#121214] rounded-lg overflow-hidden cursor-pointer transition-all duration-150 ease-out select-none',
                            isSelected
                              ? 'scale-90 border-2 border-red-500'
                              : 'border border-white/5 hover:border-zinc-500'
                          )}
                        >
                          {img.loading ? (
                            <div className="w-full h-full flex flex-col items-center justify-center bg-zinc-900 animate-pulse">
                              <Loader2 className="h-8 w-8 text-zinc-700 animate-spin" />
                              <span className="text-[9px] text-zinc-600 mt-2 font-mono">
                                GENERATING...
                              </span>
                            </div>
                          ) : (
                            <img
                              src={img.url}
                              className={cn(
                                'w-full h-full object-cover transition-all',
                                isSelected && 'opacity-60 grayscale-[0.5]'
                              )}
                              draggable={false}
                            />
                          )}
                          {!isSelected && !img.loading && (
                            <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/90 via-black/50 to-transparent pt-6 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end">
                              <div className="flex justify-between items-end">
                                <span className="text-[10px] text-zinc-300 font-medium truncate max-w-[100px]">
                                  {curProj.subs.find(
                                    (s) => s.id === img.subProjectId
                                  )?.name || 'Main'}
                                </span>
                                <span className="text-[9px] text-zinc-400 font-mono">
                                  {img.res.w}x{img.res.h}
                                </span>
                              </div>
                            </div>
                          )}
                          <div
                            className={cn(
                              'checkbox-area absolute top-2 left-2 z-20 transition-all duration-300',
                              isSelected
                                ? 'opacity-100'
                                : 'opacity-0 group-hover:opacity-100'
                            )}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedIds((prev) =>
                                prev.includes(img.id)
                                  ? prev.filter((i) => i !== img.id)
                                  : [...prev, img.id]
                              );
                            }}
                          >
                            {isSelected ? (
                              <div className="w-3 h-3 bg-red-600 rounded-full shadow-[0_0_10px_rgba(220,38,38,0.5)]" />
                            ) : (
                              <div className="w-4 h-4 rounded-full border border-white/50 bg-black/30 hover:bg-black/60 hover:border-white" />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            });
          })}
          <div className="h-[360px]" />
        </div>

        {currentTab === 'workspace' && (
          <div className="fixed-bottom-bar absolute bottom-0 left-0 right-0 bg-[#09090b] border-t border-white/10 z-30 shadow-[0_-30px_100px_rgba(0,0,0,0.9)] pb-6 pt-4">
            {isGenerating && (
              <div
                className="absolute top-0 left-0 h-0.5 bg-green-500"
                style={{
                  width: `${progress}%`,
                  transition: 'width 0.3s ease-out',
                }}
              />
            )}
            <div className="flex flex-col max-w-[1920px] mx-auto px-6 gap-3">
              <div className="flex items-center gap-4">
                <div className="flex bg-zinc-900 rounded-sm p-1 h-10 items-center border border-white/5 relative">
                  <button
                    onClick={() => setGenMode('txt2img')}
                    className={cn(
                      'px-4 text-[11px] font-medium uppercase rounded-[2px] flex items-center gap-2 transition-all h-full z-10',
                      genMode === 'txt2img'
                        ? 'bg-zinc-700 text-white shadow-sm'
                        : 'text-zinc-500 hover:text-zinc-300'
                    )}
                  >
                    <Type className="h-3.5 w-3.5" /> Txt2Img
                  </button>
                  <button
                    onClick={() => setGenMode('img2img')}
                    className={cn(
                      'px-4 text-[11px] font-medium uppercase rounded-[2px] flex items-center gap-2 transition-all h-full z-10',
                      genMode === 'img2img'
                        ? 'bg-zinc-700 text-white shadow-sm'
                        : 'text-zinc-500 hover:text-zinc-300'
                    )}
                  >
                    <ImageIcon className="h-3.5 w-3.5" /> Img2Img
                  </button>
                </div>
                <div className="h-10 flex items-center bg-zinc-900 border border-white/10 rounded-sm px-3 gap-3">
                  <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider">
                    W
                  </span>
                  <input
                    type="number"
                    value={params.width}
                    onChange={(e) =>
                      setParams({ ...params, width: +e.target.value })
                    }
                    className="w-10 bg-transparent text-xs text-white text-center outline-none font-mono"
                  />
                  <span className="text-zinc-600 text-[10px]">H</span>
                  <input
                    type="number"
                    value={params.height}
                    onChange={(e) =>
                      setParams({ ...params, height: +e.target.value })
                    }
                    className="w-10 bg-transparent text-xs text-white text-center outline-none font-mono"
                  />
                </div>
                <div className="h-10 flex items-center bg-zinc-900 border border-white/10 rounded-sm px-3 gap-3">
                  <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider">
                    Batch
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={params.batchSize}
                    onChange={(e) =>
                      setParams({ ...params, batchSize: +e.target.value })
                    }
                    className="w-8 bg-transparent text-xs text-white text-center outline-none font-mono"
                  />
                </div>
                <div className="h-10 flex items-center bg-zinc-900 border border-white/10 rounded-sm px-3 gap-3 min-w-[140px]">
                  <button
                    onClick={() => {
                      setIsFixedSeed(!isFixedSeed);
                      setParams((p) => ({
                        ...p,
                        seed: isFixedSeed
                          ? -1
                          : Math.floor(Math.random() * 999999),
                      }));
                    }}
                    className={cn(
                      'text-[10px] font-medium uppercase tracking-wider flex items-center gap-2 hover:text-white transition-colors',
                      isFixedSeed ? 'text-green-400' : 'text-zinc-500'
                    )}
                  >
                    {isFixedSeed ? (
                      <Lock className="h-3.5 w-3.5" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5" />
                    )}{' '}
                    Seed
                  </button>
                  <input
                    type="text"
                    value={isFixedSeed ? params.seed : ''}
                    placeholder="Random"
                    readOnly={!isFixedSeed}
                    className="w-full bg-transparent text-xs text-zinc-400 focus:text-white outline-none font-mono text-right"
                  />
                </div>
                {genMode === 'img2img' && (
                  <div className="h-10 flex items-center bg-zinc-900 border border-white/10 rounded-sm px-3 gap-3">
                    <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider whitespace-nowrap flex items-center gap-2">
                      <Sliders className="h-3 w-3" /> Denoise
                    </span>
                    <div className="flex items-center gap-2 w-32">
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={params.denoise}
                        onChange={(e) =>
                          setParams({
                            ...params,
                            denoise: parseFloat(e.target.value),
                          })
                        }
                        className="w-full h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer"
                      />
                      <span className="text-[10px] font-mono w-6 text-right text-zinc-300">
                        {params.denoise}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-stretch gap-4 min-h-[120px]">
                <div className="w-32 relative group shrink-0 bg-zinc-900 border border-white/10 rounded-sm flex flex-col items-center justify-center cursor-pointer hover:border-white/30 transition-colors overflow-hidden">
                  {taggerImage ? (
                    <div className="absolute inset-0 w-full h-full">
                      <img
                        src={taggerImage}
                        className="w-full h-full object-cover"
                      />
                      <button
                        className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-full hover:bg-red-500 transition-colors z-10 shadow-lg"
                        onClick={(e) => {
                          e.stopPropagation();
                          setTaggerImage(null);
                        }}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <Upload className="h-5 w-5 text-zinc-600 group-hover:text-zinc-300 mb-1 transition-colors" />
                      <span className="text-[10px] text-zinc-500 font-medium uppercase">
                        Upload
                      </span>
                    </>
                  )}
                  <input
                    type="file"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={(e) =>
                      e.target.files?.[0] &&
                      setTaggerImage(URL.createObjectURL(e.target.files[0]))
                    }
                  />
                </div>
                <div className="flex-1 flex gap-3 h-auto self-stretch">
                  <div className="flex-1 bg-zinc-900 border border-white/10 rounded-sm focus-within:ring-1 focus-within:ring-green-500/20 focus-within:border-green-500/50 transition-all flex flex-col p-3 h-full">
                    <label className="text-[10px] text-zinc-500 font-bold uppercase mb-2 flex items-center gap-2">
                      <Sparkles className="h-3 w-3 text-green-500" /> Fixed
                      opening prompt
                    </label>
                    <textarea
                      ref={fixedPromptRef}
                      value={fixedPrompt}
                      onChange={(e) => setFixedPrompt(e.target.value)}
                      className="w-full bg-transparent text-sm text-white placeholder:text-zinc-700 outline-none resize-none scrollbar-hide flex-1 min-h-[80px]"
                      placeholder="Common style tags..."
                    />
                  </div>
                  <div className="flex-[2] bg-zinc-900 border border-white/10 rounded-sm focus-within:ring-1 focus-within:ring-blue-500/20 focus-within:border-blue-500/50 transition-all flex flex-col p-3 h-full">
                    <label className="text-[10px] text-zinc-500 font-bold uppercase mb-2 flex items-center gap-2">
                      <FileText className="h-3 w-3 text-blue-500" /> Content
                      prompt
                    </label>
                    <textarea
                      ref={contentPromptRef}
                      value={contentPrompt}
                      onChange={(e) => setContentPrompt(e.target.value)}
                      className="w-full bg-transparent text-sm text-zinc-300 placeholder:text-zinc-700 outline-none resize-none scrollbar-hide flex-1 min-h-[80px]"
                      placeholder="Describe specific content..."
                    />
                  </div>
                </div>
                <div className="w-48 flex flex-col gap-2 shrink-0 self-stretch">
                  <button
                    className="flex-1 bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-300 rounded-sm text-[11px] font-normal tracking-wide flex items-center justify-center gap-2 transition-all min-h-[40px]"
                    title="Interrogate Image"
                  >
                    <ScanLine className="h-4 w-4" /> Interrogate
                  </button>
                  <button
                    onClick={handleGenerate}
                    className="flex-[1.5] bg-white hover:bg-zinc-200 text-black rounded-sm text-xs font-normal tracking-wide flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(255,255,255,0.1)] transition-all active:scale-95 min-h-[60px]"
                  >
                    <Sparkles className="h-4 w-4" />{' '}
                    {isGenerating ? `Generating...` : `Generate`}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* --- Modals --- */}
      {modalType !== 'none' && (
        <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-sm flex items-center justify-center">
          <div className="bg-[#121214] border border-white/10 rounded-xl p-6 max-w-sm w-full shadow-2xl space-y-4">
            {[
              'deleteFiles',
              'deleteProject',
              'deleteSub',
              'deleteChild',
              'emptyTrash',
            ].includes(modalType) && (
              <h3 className="text-lg font-medium text-white">
                Confirm Delete?
              </h3>
            )}
            {[
              'renameProject',
              'renameSub',
              'renameChild',
              'newSub',
              'newChild',
            ].includes(modalType) && (
              <h3 className="text-lg font-medium text-white">Enter Name</h3>
            )}
            <p className="text-sm text-zinc-400">
              Are you sure? This action requires confirmation.
            </p>
            {[
              'renameProject',
              'renameSub',
              'renameChild',
              'newSub',
              'newChild',
            ].includes(modalType) && (
              <input
                autoFocus
                type="text"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                className="w-full bg-zinc-900 border border-white/10 rounded px-3 py-2 text-sm text-white focus:border-indigo-500 outline-none"
              />
            )}
            <div className="flex gap-3 justify-end pt-2">
              <button
                onClick={() => setModalType('none')}
                className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs rounded border border-white/5"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (modalType === 'deleteFiles')
                    handleBatchAction('permanent');
                  else if (modalType === 'deleteProject')
                    executeDeleteProject();
                  else if (modalType === 'deleteSub') executeDeleteSub();
                  else if (modalType === 'deleteChild') executeDeleteChild();
                  else if (modalType === 'emptyTrash') executeEmptyTrash();
                  else if (modalType === 'renameProject')
                    executeRenameProject();
                  else if (modalType === 'renameSub') executeRenameSub();
                  else if (modalType === 'renameChild') executeRenameChild();
                  else if (modalType === 'newSub') executeAddSub();
                  else if (modalType === 'newChild') executeAddChild();
                }}
                className="px-4 py-2 bg-white text-black text-xs rounded font-bold hover:bg-zinc-200"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- Lightbox --- */}
      {activeLightboxImg && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-md flex select-none overflow-hidden"
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
        >
          <div className="flex w-full h-full">
            <div className="flex-1 relative flex items-center justify-center min-w-0">
              {zoomLevel === 1 && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      navigateImage('prev');
                    }}
                    className="absolute left-6 z-50 p-4 text-zinc-500 hover:text-white hover:bg-white/10 rounded-full"
                  >
                    <ChevronLeft className="h-8 w-8" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      navigateImage('next');
                    }}
                    className="absolute right-6 z-50 p-4 text-zinc-500 hover:text-white hover:bg-white/10 rounded-full"
                  >
                    <ChevronRight className="h-8 w-8" />
                  </button>
                </>
              )}
              <div
                style={{
                  transform: `translate(${panPos.x}px, ${panPos.y}px) scale(${zoomLevel})`,
                  transition: isDragging ? 'none' : 'transform 0.1s ease-out',
                  cursor:
                    zoomLevel > 1
                      ? isDragging
                        ? 'grabbing'
                        : 'grab'
                      : 'default',
                }}
                className="relative origin-center"
              >
                <img
                  src={activeLightboxImg.url || ''}
                  className="max-w-[calc(100vw-380px)] max-h-[90vh] object-contain shadow-2xl rounded-sm pointer-events-none"
                  draggable={false}
                />
              </div>
              <div
                className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-2 bg-black/50 backdrop-blur rounded-full p-2 border border-white/10 z-50"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={() => {
                    setZoomLevel((z) => Math.max(z - 0.5, 1));
                    setPanPos({ x: 0, y: 0 });
                  }}
                  className="p-2 hover:bg-white/20 rounded-full"
                >
                  <ZoomOut className="h-4 w-4 text-white" />
                </button>
                <span className="w-12 text-center text-xs text-white font-mono flex items-center justify-center">
                  {Math.round(zoomLevel * 100)}%
                </span>
                <button
                  onClick={() => setZoomLevel((z) => Math.min(z + 0.5, 5))}
                  className="p-2 hover:bg-white/20 rounded-full"
                >
                  <ZoomIn className="h-4 w-4 text-white" />
                </button>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsInfoPanelOpen(!isInfoPanelOpen);
                }}
                className={cn(
                  'absolute bottom-6 right-6 p-3 rounded-full border z-50 transition-all',
                  isInfoPanelOpen
                    ? 'bg-white text-black border-white'
                    : 'bg-black/50 text-white border-white/20 hover:bg-white/10'
                )}
              >
                <Info className="h-5 w-5" />
              </button>
              <button
                onClick={() => setLightboxImgId(null)}
                className="absolute top-6 right-6 p-2 text-zinc-500 hover:text-white bg-black/50 rounded-full border border-white/10 z-50"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            {isInfoPanelOpen && (
              <div
                className="w-[360px] flex-shrink-0 bg-[#121214] border-l border-white/10 p-6 flex flex-col gap-6 overflow-y-auto h-full z-[60] shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex justify-between items-start">
                  <h2 className="text-lg font-bold text-white">
                    Image Details
                  </h2>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-zinc-500 uppercase">
                    Prompt
                  </label>
                  <div className="p-3 bg-zinc-900 rounded-md border border-white/5 text-sm text-zinc-300 leading-relaxed relative group">
                    {activeLightboxImg.prompt}
                    <button
                      className="absolute top-2 right-2 p-1.5 bg-black/50 rounded text-zinc-400 hover:text-white hover:bg-green-500/20 transition-all opacity-0 group-hover:opacity-100"
                      onClick={() => copyPrompt(activeLightboxImg.prompt)}
                    >
                      {isCopied ? (
                        <Check className="h-3 w-3 text-green-500" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                  <button
                    className="w-full py-2 bg-zinc-800 text-white font-bold text-xs rounded hover:bg-zinc-700 flex items-center justify-center gap-2 border border-white/10"
                    onClick={() => useImage(activeLightboxImg.url || '')}
                  >
                    <ArrowUpRight className="h-4 w-4" /> Use Image
                  </button>
                </div>
                {activeLightboxImg.negativePrompt && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-red-900/50 uppercase">
                      Negative Prompt
                    </label>
                    <div className="p-3 bg-red-950/10 rounded-md border border-red-900/20 text-sm text-zinc-400 leading-relaxed">
                      {activeLightboxImg.negativePrompt}
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-y-4 gap-x-2 bg-zinc-900/50 p-4 rounded-lg border border-white/5">
                  <div>
                    <label className="text-[10px] text-zinc-500 uppercase">
                      Model
                    </label>
                    <p className="text-sm text-white font-medium">2xLabs</p>
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-500 uppercase">
                      Seed
                    </label>
                    <p className="text-sm font-mono text-zinc-300">
                      {activeLightboxImg.seed}
                    </p>
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-500 uppercase">
                      Res
                    </label>
                    <p className="text-sm font-mono text-zinc-300">
                      {activeLightboxImg.res.w}x{activeLightboxImg.res.h}
                    </p>
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-500 uppercase">
                      Time
                    </label>
                    <p className="text-sm text-zinc-300">
                      {activeLightboxImg.timeTaken}
                    </p>
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-500 uppercase">
                      Created
                    </label>
                    <p className="text-xs text-zinc-400">
                      {formatDateFull(activeLightboxImg.createdAt)}
                    </p>
                  </div>
                  <div>
                    <label className="text-[10px] text-zinc-500 uppercase">
                      User
                    </label>
                    <p className="text-xs text-zinc-400">
                      {activeLightboxImg.user}
                    </p>
                  </div>
                </div>
                <div className="pt-6 mt-auto border-t border-white/10 flex gap-3">
                  <button
                    onClick={() =>
                      downloadImage(
                        activeLightboxImg.url || '',
                        activeLightboxImg.id
                      )
                    }
                    className="flex-1 py-3 bg-white text-black font-bold text-xs rounded-lg hover:bg-zinc-200 flex items-center justify-center gap-2"
                  >
                    <Download className="h-4 w-4" /> Download
                  </button>
                  <button
                    className="flex-1 py-3 bg-zinc-800 text-white font-bold text-xs rounded-lg hover:bg-zinc-700 flex items-center justify-center gap-2 border border-white/10"
                    onClick={() => handleRecreate(activeLightboxImg)}
                  >
                    <History className="h-4 w-4" /> Recreate
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
