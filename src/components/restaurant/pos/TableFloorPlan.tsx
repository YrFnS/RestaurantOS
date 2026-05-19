'use client';

import React, { useState, useMemo } from 'react';
import { useRestaurantStore, RestaurantTable } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Map,
  LayoutGrid,
  List,
  Users,
  Armchair,
  Grid3X3,
  Circle,
  Square,
} from 'lucide-react';
import { motion } from 'framer-motion';

// ============ STATUS COLOR MAP ============
const STATUS_CONFIG: Record<string, { bg: string; border: string; text: string; label: string; dot: string }> = {
  open: {
    bg: 'fill-emerald-200 stroke-emerald-500',
    border: 'stroke-emerald-600',
    text: 'text-emerald-800',
    label: 'Available',
    dot: 'bg-emerald-500',
  },
  occupied: {
    bg: 'fill-red-200 stroke-red-500',
    border: 'stroke-red-600',
    text: 'text-red-800',
    label: 'Occupied',
    dot: 'bg-red-500',
  },
  bill_printed: {
    bg: 'fill-amber-200 stroke-amber-500',
    border: 'stroke-amber-600',
    text: 'text-amber-800',
    label: 'Bill Printed',
    dot: 'bg-amber-500',
  },
  needs_cleaning: {
    bg: 'fill-gray-200 stroke-gray-400',
    border: 'stroke-gray-500',
    text: 'text-gray-600',
    label: 'Needs Cleaning',
    dot: 'bg-gray-400',
  },
  reserved: {
    bg: 'fill-sky-200 stroke-sky-500',
    border: 'stroke-sky-600',
    text: 'text-sky-800',
    label: 'Reserved',
    dot: 'bg-sky-500',
  },
};

// ============ FLOOR PLAN VIEW ============
interface FloorPlanViewProps {
  tables: RestaurantTable[];
  selectedTableId: string | null;
  onSelectTable: (id: string | null) => void;
}

function FloorPlanView({ tables, selectedTableId, onSelectTable }: FloorPlanViewProps) {
  // Group tables by section
  const sections = useMemo(() => {
    const sectionMap = new Map<string, RestaurantTable[]>();
    tables.forEach((t) => {
      const sec = t.section || 'Main Floor';
      if (!sectionMap.has(sec)) sectionMap.set(sec, []);
      sectionMap.get(sec)!.push(t);
    });
    return Array.from(sectionMap.entries());
  }, [tables]);

  // Calculate bounds for the entire floor plan
  const bounds = useMemo(() => {
    if (tables.length === 0) return { minX: 0, minY: 0, maxX: 800, maxY: 600 };
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    tables.forEach((t) => {
      minX = Math.min(minX, t.x);
      minY = Math.min(minY, t.y);
      maxX = Math.max(maxX, t.x + t.width);
      maxY = Math.max(maxY, t.y + t.height);
    });
    return {
      minX: Math.max(0, minX - 40),
      minY: Math.max(0, minY - 60),
      maxX: maxX + 40,
      maxY: maxY + 40,
    };
  }, [tables]);

  const planWidth = Math.max(800, bounds.maxX - bounds.minX + 80);
  const planHeight = Math.max(600, bounds.maxY - bounds.minY + 80);

  return (
    <div className="relative w-full overflow-auto bg-muted/30 rounded-lg border">
      {/* Grid background pattern */}
      <svg
        width={planWidth}
        height={planHeight}
        className="block"
        style={{ minWidth: planWidth, minHeight: planHeight }}
      >
        <defs>
          <pattern id="grid-pattern" width="40" height="40" patternUnits="userSpaceOnUse">
            <path
              d="M 40 0 L 0 0 0 40"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.5"
              className="text-muted-foreground/20"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="var(--background)" />
        <rect width="100%" height="100%" fill="url(#grid-pattern)" />

        {/* Section labels */}
        {sections.map(([section, sectionTables]) => {
          // Calculate section bounds
          let sMinX = Infinity, sMinY = Infinity;
          sectionTables.forEach((t) => {
            sMinX = Math.min(sMinX, t.x);
            sMinY = Math.min(sMinY, t.y);
          });
          return (
            <text
              key={section}
              x={sMinX}
              y={sMinY - 12}
              className="fill-muted-foreground text-xs font-semibold uppercase tracking-wider"
              fontSize="12"
            >
              {section}
            </text>
          );
        })}

        {/* Tables */}
        {tables.map((table) => {
          const config = STATUS_CONFIG[table.status] || STATUS_CONFIG.open;
          const isSelected = table.id === selectedTableId;
          const isRound = table.shape === 'round' || table.shape === 'circle';

          return (
            <g
              key={table.id}
              className="cursor-pointer"
              onClick={() => onSelectTable(isSelected ? null : table.id)}
            >
              {isRound ? (
                  <>
                    {/* Shadow */}
                    <ellipse
                      cx={table.x + table.width / 2}
                      cy={table.y + table.height / 2 + 2}
                      rx={table.width / 2}
                      ry={table.height / 2}
                      className="fill-black/5"
                    />
                    {/* Table body */}
                    <ellipse
                      cx={table.x + table.width / 2}
                      cy={table.y + table.height / 2}
                      rx={table.width / 2}
                      ry={table.height / 2}
                      className={`${config.bg} ${isSelected ? config.border : ''}`}
                      strokeWidth={isSelected ? 3 : 1.5}
                    />
                  </>
                ) : (
                  <>
                    {/* Shadow */}
                    <rect
                      x={table.x + 2}
                      y={table.y + 2}
                      width={table.width}
                      height={table.height}
                      rx={6}
                      className="fill-black/5"
                    />
                    {/* Table body */}
                    <rect
                      x={table.x}
                      y={table.y}
                      width={table.width}
                      height={table.height}
                      rx={6}
                      className={`${config.bg} ${isSelected ? config.border : ''}`}
                      strokeWidth={isSelected ? 3 : 1.5}
                    />
                  </>
                )}
                {/* Table number */}
                <text
                  x={table.x + table.width / 2}
                  y={table.y + table.height / 2 - 4}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className={`${config.text} font-bold`}
                  fontSize="14"
                >
                  {table.number}
                </text>
                {/* Capacity */}
                <text
                  x={table.x + table.width / 2}
                  y={table.y + table.height / 2 + 10}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className={`${config.text} opacity-70`}
                  fontSize="9"
                >
                  {table.capacity} seats
                </text>
                {/* Selection ring */}
                {isSelected && (
                  <>
                    {isRound ? (
                      <ellipse
                        cx={table.x + table.width / 2}
                        cy={table.y + table.height / 2}
                        rx={table.width / 2 + 5}
                        ry={table.height / 2 + 5}
                        fill="none"
                        className="stroke-emerald-500"
                        strokeWidth={2}
                        strokeDasharray="6 3"
                      >
                        <animateTransform
                          attributeName="transform"
                          type="rotate"
                          from={`0 ${table.x + table.width / 2} ${table.y + table.height / 2}`}
                          to={`360 ${table.x + table.width / 2} ${table.y + table.height / 2}`}
                          dur="20s"
                          repeatCount="indefinite"
                        />
                      </ellipse>
                    ) : (
                      <rect
                        x={table.x - 5}
                        y={table.y - 5}
                        width={table.width + 10}
                        height={table.height + 10}
                        rx={9}
                        fill="none"
                        className="stroke-emerald-500"
                        strokeWidth={2}
                        strokeDasharray="6 3"
                      >
                        <animateTransform
                          attributeName="transform"
                          type="rotate"
                          from={`0 ${table.x + table.width / 2} ${table.y + table.height / 2}`}
                          to={`360 ${table.x + table.width / 2} ${table.y + table.height / 2}`}
                          dur="20s"
                          repeatCount="indefinite"
                        />
                      </rect>
                    )}
                  </>
                )}
              </g>
          );
        })}
      </svg>
    </div>
  );
}

// ============ LIST VIEW ============
interface ListViewProps {
  tables: RestaurantTable[];
  selectedTableId: string | null;
  onSelectTable: (id: string | null) => void;
}

function ListView({ tables, selectedTableId, onSelectTable }: ListViewProps) {
  // Group by section
  const sections = useMemo(() => {
    const sectionMap = new Map<string, RestaurantTable[]>();
    tables.forEach((t) => {
      const sec = t.section || 'Main Floor';
      if (!sectionMap.has(sec)) sectionMap.set(sec, []);
      sectionMap.get(sec)!.push(t);
    });
    return Array.from(sectionMap.entries());
  }, [tables]);

  return (
    <div className="space-y-4">
      {sections.map(([section, sectionTables]) => (
        <div key={section}>
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
            {section}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {sectionTables.map((table) => {
              const config = STATUS_CONFIG[table.status] || STATUS_CONFIG.open;
              const isSelected = table.id === selectedTableId;

              return (
                <motion.button
                  key={table.id}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onSelectTable(isSelected ? null : table.id)}
                  className={`relative flex flex-col items-center gap-1 p-3 rounded-xl border-2 transition-all ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50 shadow-md'
                      : 'border-transparent bg-card hover:border-border hover:shadow-sm'
                  }`}
                >
                  {/* Status dot */}
                  <div className={`absolute top-2 right-2 w-2.5 h-2.5 rounded-full ${config.dot}`} />

                  {/* Table shape icon */}
                  {table.shape === 'round' || table.shape === 'circle' ? (
                    <Circle className={`h-6 w-6 ${config.text} opacity-60`} />
                  ) : (
                    <Square className={`h-6 w-6 ${config.text} opacity-60`} />
                  )}

                  <span className={`font-bold text-sm ${config.text}`}>Table {table.number}</span>
                  <span className="text-xs text-muted-foreground flex items-center gap-0.5">
                    <Users className="h-3 w-3" />
                    {table.capacity}
                  </span>
                  <Badge
                    variant="secondary"
                    className={`text-[10px] px-1.5 py-0 ${config.bg.replace('fill-', 'bg-').replace('stroke-', '')} ${config.text}`}
                  >
                    {config.label}
                  </Badge>
                </motion.button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// ============ LEGEND ============
function FloorPlanLegend() {
  return (
    <div className="flex flex-wrap items-center gap-3 px-1 py-2 text-xs">
      {Object.entries(STATUS_CONFIG).map(([key, config]) => (
        <div key={key} className="flex items-center gap-1.5">
          <div className={`w-3 h-3 rounded-full ${config.dot}`} />
          <span className="text-muted-foreground">{config.label}</span>
        </div>
      ))}
    </div>
  );
}

// ============ MAIN COMPONENT ============
export default function TableFloorPlan() {
  const { tables, selectedTableId, setSelectedTableId } = useRestaurantStore();
  const [viewMode, setViewMode] = useState<'floor' | 'list'>('floor');

  const handleSelectTable = (id: string | null) => {
    setSelectedTableId(id);
  };

  // Status counts
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    tables.forEach((t) => {
      counts[t.status] = (counts[t.status] || 0) + 1;
    });
    return counts;
  }, [tables]);

  return (
    <div className="flex flex-col h-full">
      {/* Header with toggle and legend */}
      <div className="shrink-0 space-y-2 pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Map className="h-5 w-5 text-emerald-600" />
            <h2 className="font-semibold text-base">Table Floor Plan</h2>
            <Badge variant="outline" className="text-xs">
              {tables.length} tables
            </Badge>
          </div>
          <div className="flex items-center gap-1 bg-muted rounded-lg p-0.5">
            <Button
              variant={viewMode === 'floor' ? 'default' : 'ghost'}
              size="sm"
              className={`h-7 px-2.5 text-xs gap-1 ${viewMode === 'floor' ? 'bg-emerald-600 hover:bg-emerald-700' : ''}`}
              onClick={() => setViewMode('floor')}
            >
              <Grid3X3 className="h-3 w-3" />
              Floor Plan
            </Button>
            <Button
              variant={viewMode === 'list' ? 'default' : 'ghost'}
              size="sm"
              className={`h-7 px-2.5 text-xs gap-1 ${viewMode === 'list' ? 'bg-emerald-600 hover:bg-emerald-700' : ''}`}
              onClick={() => setViewMode('list')}
            >
              <List className="h-3 w-3" />
              List
            </Button>
          </div>
        </div>

        {/* Status summary */}
        <div className="flex flex-wrap gap-2">
          {Object.entries(STATUS_CONFIG).map(([status, config]) => {
            const count = statusCounts[status] || 0;
            if (count === 0) return null;
            return (
              <div
                key={status}
                className="flex items-center gap-1.5 text-xs px-2 py-1 rounded-md bg-muted/50"
              >
                <div className={`w-2 h-2 rounded-full ${config.dot}`} />
                <span className="text-muted-foreground">{config.label}:</span>
                <span className="font-semibold">{count}</span>
              </div>
            );
          })}
        </div>

        <FloorPlanLegend />
      </div>

      <Separator />

      {/* Floor Plan or List */}
      <div className="flex-1 min-h-0 mt-3">
        {viewMode === 'floor' ? (
          <ScrollArea className="h-full">
            <FloorPlanView
              tables={tables}
              selectedTableId={selectedTableId}
              onSelectTable={handleSelectTable}
            />
          </ScrollArea>
        ) : (
          <ScrollArea className="h-full">
            <ListView
              tables={tables}
              selectedTableId={selectedTableId}
              onSelectTable={handleSelectTable}
            />
          </ScrollArea>
        )}
      </div>

      {/* Selected table info */}
      {selectedTableId && (
        <div className="shrink-0 mt-3 pt-3 border-t">
          <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-lg p-3">
            <div className="flex items-center gap-2">
              <Armchair className="h-5 w-5 text-emerald-600" />
              <div>
                <div className="font-semibold text-sm text-emerald-800">
                  Table {tables.find((t) => t.id === selectedTableId)?.number}
                </div>
                <div className="text-xs text-emerald-600">
                  {tables.find((t) => t.id === selectedTableId)?.capacity} seats
                  {' · '}
                  {tables.find((t) => t.id === selectedTableId)?.section || 'Main Floor'}
                </div>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="text-xs border-emerald-300 text-emerald-700 hover:bg-emerald-100"
              onClick={() => setSelectedTableId(null)}
            >
              Deselect
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
