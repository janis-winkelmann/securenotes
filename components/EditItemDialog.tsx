"use client";

import { useState, useEffect } from "react";
import * as Icons from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface EditItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  initialName: string;
  initialColor?: string;
  initialIcon?: string;
  onSave: (data: { name: string; color: string; icon: string }) => void;
  type: "folder" | "file";
}

const COLORS = [
  { name: "Default", value: "#a79393" },
  { name: "Red", value: "#ef4444" },
  { name: "Orange", value: "#f97316" },
  { name: "Yellow", value: "#eab308" },
  { name: "Green", value: "#22c55e" },
  { name: "Teal", value: "#14b8a6" },
  { name: "Cyan", value: "#06b6d4" },
  { name: "Light Blue", value: "#0ea5e9" },
  { name: "Blue", value: "#3b82f6" },
  { name: "Indigo", value: "#6366f1" },
  { name: "Purple", value: "#a855f7" },
  { name: "Pink", value: "#ec4899" },
];

const ICONS = [
  { name: "File", icon: "File" },
  { name: "FileText", icon: "FileText" },
  { name: "FileCode", icon: "FileCode" },
  { name: "FileJson", icon: "FileJson" },
  { name: "Folder", icon: "Folder" },
  { name: "FolderOpen", icon: "FolderOpen" },
  { name: "Notebook", icon: "Notebook" },
  { name: "Book", icon: "Book" },
  { name: "Bookmark", icon: "Bookmark" },
  { name: "Star", icon: "Star" },
  { name: "Heart", icon: "Heart" },
  { name: "Settings", icon: "Settings" },
  { name: "AudioLines", icon: "AudioLines" },
  { name: "Ban", icon: "Ban" },
  { name: "Bell", icon: "Bell" },
  { name: "Bomb", icon: "Bomb" },
  { name: "Brain", icon: "Brain" },
  { name: "CalendarRange", icon: "CalendarRange" },
  { name: "Camera", icon: "Camera" },
  { name: "Cat", icon: "Cat" },
  { name: "CircleUser", icon: "CircleUser" },
  { name: "Cpu", icon: "Cpu" },
  { name: "Crosshair", icon: "Crosshair" },
  { name: "Eye", icon: "Eye" },
  { name: "Gamepad2", icon: "Gamepad2" },
  { name: "Ghost", icon: "Ghost" },
  { name: "Gem", icon: "Gem" },
  { name: "Globe", icon: "Globe" },
  { name: "LockKeyhole", icon: "LockKeyhole" },
  { name: "Maximize", icon: "Maximize" },
  { name: "MapPin", icon: "MapPin" },
  { name: "Pizza", icon: "Pizza" },
  { name: "Search", icon: "Search" },
  { name: "Shield", icon: "Shield" },
  { name: "ShoppingCart", icon: "ShoppingCart" },
  { name: "Smile", icon: "Smile" },
  { name: "ThumbsDown", icon: "ThumbsDown" },
  { name: "ThumbsUp", icon: "ThumbsUp" },
  { name: "Trash2", icon: "Trash2" },
  { name: "Wallet", icon: "Wallet" },
];

export function EditItemDialog({
  open,
  onOpenChange,
  title,
  initialName,
  initialColor = "#a79393",
  initialIcon = "File",
  onSave,
  type,
}: EditItemDialogProps) {
  const [name, setName] = useState(initialName);
  const [color, setColor] = useState(initialColor);
  const [icon, setIcon] = useState(initialIcon);

  useEffect(() => {
    setName(initialName);
  }, [initialName]);

  useEffect(() => {
    setColor(initialColor);
  }, [initialColor]);

  useEffect(() => {
    setIcon(initialIcon);
  }, [initialIcon]);

  useEffect(() => {
    if (open) {
      setName(initialName);
      setColor(initialColor);
      setIcon(initialIcon);
    }
  }, [open, initialName, initialColor, initialIcon]);

  const handleSave = () => {
    onSave({ name, color, icon });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-none border border-border shadow-none sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-sm font-medium">{title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">name</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`Enter ${type} name`}
              className="rounded-none focus-visible:ring-0 focus-visible:ring-offset-0"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSave();
                }
              }}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">color</label>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => {
                const buttonStyle = {
                  backgroundColor: c.value
                    ? color === c.value
                      ? c.value
                      : `${c.value}20`
                    : undefined,
                  borderColor: c.value || undefined,
                };
                return (
                  <button
                    key={c.value}
                    className={cn(
                      "w-6 h-6 flex items-center justify-center border",
                      color === c.value ? "border-1" : "border-border",
                      color === c.value ? "" : "hover:border-1",
                      !c.value && "bg-background",
                      color === c.value ? "cursor-default" : "cursor-pointer"
                    )}
                    style={buttonStyle}
                    onClick={() => setColor(c.value)}
                  />
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">icon</label>
            <div className="flex flex-wrap gap-2">
              {ICONS.map((i) => {
                const IconComponent = Icons[
                  i.icon as keyof typeof Icons
                ] as LucideIcon;
                const buttonStyle = {
                  borderColor: icon === i.icon ? color : undefined,
                  backgroundColor: `${color}10`,
                };
                return (
                  <button
                    key={i.icon}
                    className={cn(
                      "w-8 h-8 flex items-center justify-center border",
                      icon === i.icon ? "border-1" : "border-border",
                      icon === i.icon ? "" : "hover:border-1",
                      icon === i.icon ? "cursor-default" : "cursor-pointer"
                    )}
                    style={buttonStyle}
                    onClick={() => setIcon(i.icon)}
                  >
                    <IconComponent
                      className="h-4 w-4"
                      style={color ? { color } : undefined}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className=""
          >
            cancel
          </Button>
          <Button onClick={handleSave} className="">
            save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
