import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Panel,
  PanelGroup,
  PanelResizeHandle,
  type ImperativePanelHandle,
} from "react-resizable-panels";
import {
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  GripVertical,
} from "lucide-react";
import { Button } from "../ui/button";

export function LiveWorkspacePanels({
  navigation,
  workspace,
  previews,
}: {
  navigation: ReactNode;
  workspace: ReactNode;
  previews: ReactNode;
}) {
  const left = useRef<ImperativePanelHandle>(null),
    right = useRef<ImperativePanelHandle>(null);
  const [leftClosed, setLeftClosed] = useState(false),
    [rightClosed, setRightClosed] = useState(false);
  const [vertical, setVertical] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const update = () => setVertical(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const handle = (label: string) => (
    <PanelResizeHandle
      aria-label={label}
      className="relative z-10 flex shrink-0 items-center justify-center bg-border p-px outline-none focus-visible:bg-primary data-[resize-handle-state=drag]:bg-primary"
    >
      <span className="absolute rounded border bg-card px-px text-muted-foreground">
        <GripVertical className="size-3" />
      </span>
    </PanelResizeHandle>
  );
  return (
    <PanelGroup
      key={vertical ? "vertical" : "horizontal"}
      direction={vertical ? "vertical" : "horizontal"}
      autoSaveId={vertical ? "live-panels-mobile-v2" : "live-panels-desktop"}
      className="min-h-0 flex-1 overflow-hidden"
    >
      <Panel
        ref={left}
        id="navigation"
        order={1}
        defaultSize={vertical ? 7 : 22}
        minSize={14}
        maxSize={40}
        collapsible
        collapsedSize={vertical ? 7 : 3.5}
        onCollapse={() => setLeftClosed(true)}
        onExpand={() => setLeftClosed(false)}
      >
        <div className="relative flex h-full min-h-0 flex-col">
          <div className="flex shrink-0 justify-end border-b px-1 py-1">
            <Button
              size="icon"
              variant="ghost"
              className="size-6"
              aria-label={
                leftClosed
                  ? "Expand service flow panel"
                  : "Collapse service flow panel"
              }
              onClick={() =>
                leftClosed ? left.current?.expand() : left.current?.collapse()
              }
            >
              {leftClosed ? (
                <PanelLeftOpen className="size-3.5" />
              ) : (
                <PanelLeftClose className="size-3.5" />
              )}
            </Button>
          </div>
          {!leftClosed && navigation}
        </div>
      </Panel>
      {handle("Resize service flow and workspace")}
      <Panel
        id="workspace"
        order={2}
        defaultSize={vertical ? 33 : 46}
        minSize={25}
      >
        {workspace}
      </Panel>
      {handle("Resize workspace and output previews")}
      <Panel
        ref={right}
        id="previews"
        order={3}
        defaultSize={vertical ? 60 : 32}
        minSize={20}
        maxSize={vertical ? 75 : 50}
        collapsible
        collapsedSize={vertical ? 7 : 3.5}
        onCollapse={() => setRightClosed(true)}
        onExpand={() => setRightClosed(false)}
      >
        <div className="flex h-full min-h-0 flex-col">
          <div className="flex shrink-0 border-b px-1 py-1">
            <Button
              size="icon"
              variant="ghost"
              className="size-6"
              aria-label={
                rightClosed
                  ? "Expand output preview panel"
                  : "Collapse output preview panel"
              }
              onClick={() =>
                rightClosed
                  ? right.current?.expand()
                  : right.current?.collapse()
              }
            >
              {rightClosed ? (
                <PanelRightOpen className="size-3.5" />
              ) : (
                <PanelRightClose className="size-3.5" />
              )}
            </Button>
          </div>
          {!rightClosed && previews}
        </div>
      </Panel>
    </PanelGroup>
  );
}

/** Constrains the existing 16:9 preview by both available width and height. */
export function FittedPreview({ children }: { children: ReactNode }) {
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number>();
  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const measure = () =>
      setWidth(
        Math.max(
          0,
          Math.min(element.clientWidth, (element.clientHeight * 16) / 9),
        ),
      );
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={frame}
      className="flex min-h-0 flex-1 items-center justify-center overflow-hidden"
    >
      <div
        data-fitted-preview="true"
        className="max-w-full"
        style={{ width: width ?? "100%" }}
      >
        {children}
      </div>
    </div>
  );
}
