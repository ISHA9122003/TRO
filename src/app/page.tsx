"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TrafficPrediction } from '@/components/TrafficPrediction';
import { TrafficAPI, safePredict } from '@/lib/trafficApi';

// Graph data structure for Bengaluru locations
// 🔹 Top-level note:
// This React + TypeScript module implements a Travel Route Optimizer (TRO) using
// graph-theory concepts: nodes, edges, adjacency matrix, and algorithms:
// - Dijkstra (shortest path)
// - A* (best-first search with heuristic)
// - A simple TSP nearest-neighbor heuristic (for multi-stop routing)
// The UI contains components to visualize and interact with the graph and route.

// 🧮 -- Graph data structures (TypeScript interfaces) --
// These types describe the shape of nodes, edges, routes and preferences used by the algorithms.

// ⚙️ Node: represents a place/vertex in the graph
interface Node {
  id: string;
  name: string;
  lat: number;
  lng: number;
  type: 'major' | 'minor' | 'commercial' | 'residential';
}
// ⚙️ Edge: represents a directed edge in the graph with rich metadata.
// Note: the code models a bidirectional graph by adding both directions as separate Edge objects.

interface Edge {
  from: string;
  to: string;
  distance: number;
  time: number;
  cost: number;
  roadType: 'highway' | 'arterial' | 'local';
  trafficFactor: number;
  tollCost: number;
  emissions: number;
}

interface Route {
  path: string[];
  totalDistance: number;
  totalTime: number;
  totalCost: number;
  totalEmissions: number;
  algorithm: string;
  waypoints: Node[];
}

interface RoutePreferences {
  prioritizeTime: boolean;
  prioritizeDistance: boolean;
  prioritizeCost: boolean;
  avoidTolls: boolean;
  avoidHighways: boolean;
  ecoFriendly: boolean;
  maxDetour: number;
}

interface SegmentDetail {
  from: Node;
  to: Node;
  edge: Edge;
  segmentNumber: number;
}

// Bengaluru locations data
// 🧮 -- Static graph data: Bengaluru nodes and edges --
// The `bengaluruNodes` array lists vertices; `bengaluruEdges` lists directed edges.
// The edges are defined in both directions to represent bidirectional roads explicitly.
// This is a common pattern: treat the graph as directed but include both (u->v) and (v->u).
const bengaluruNodes: Node[] = [
  { id: 'mg_road', name: 'MG Road', lat: 12.9716, lng: 77.5946, type: 'commercial' },
  { id: 'koramangala', name: 'Koramangala', lat: 12.9352, lng: 77.6245, type: 'commercial' },
  { id: 'whitefield', name: 'Whitefield', lat: 12.9698, lng: 77.7500, type: 'commercial' },
  { id: 'electronic_city', name: 'Electronic City', lat: 12.8456, lng: 77.6603, type: 'commercial' },
  { id: 'hebbal', name: 'Hebbal', lat: 13.0358, lng: 77.5970, type: 'major' },
  { id: 'jp_nagar', name: 'JP Nagar', lat: 12.9083, lng: 77.5833, type: 'residential' },
  { id: 'indira_nagar', name: 'Indiranagar', lat: 12.9719, lng: 77.6412, type: 'commercial' },
  { id: 'marathahalli', name: 'Marathahalli', lat: 12.9591, lng: 77.6974, type: 'commercial' },
  { id: 'btm_layout', name: 'BTM Layout', lat: 12.9165, lng: 77.6101, type: 'residential' },
  { id: 'jayanagar', name: 'Jayanagar', lat: 12.9254, lng: 77.5838, type: 'residential' },
  { id: 'silk_board', name: 'Silk Board', lat: 12.9176, lng: 77.6162, type: 'major' },
  { id: 'banashankari', name: 'Banashankari', lat: 12.9250, lng: 77.5500, type: 'residential' },
  { id: 'cunningham_road', name: 'Cunningham Road', lat: 12.9957, lng: 77.5900, type: 'commercial' },
  { id: 'malleswaram', name: 'Malleswaram', lat: 13.0031, lng: 77.5733, type: 'residential' },
  { id: 'rajajinagar', name: 'Rajajinagar', lat: 12.9991, lng: 77.5551, type: 'residential' },
];

// Complete bidirectional graph edges with realistic Bengaluru traffic data
// 🔹 Note: The edges array is long — each pair added twice creates bidirectional connectivity.
// For each edge we provide realistic-looking numbers for distance, time, cost, traffic, tolls and emissions.
// These numbers are used both for visualization and as inputs to the path-finding weight function.

const bengaluruEdges: Edge[] = [
  // MG Road connections (bidirectional)
  { from: 'mg_road', to: 'koramangala', distance: 5.2, time: 15, cost: 25, roadType: 'arterial', trafficFactor: 1.4, tollCost: 0, emissions: 1.2 },
  { from: 'koramangala', to: 'mg_road', distance: 5.2, time: 15, cost: 25, roadType: 'arterial', trafficFactor: 1.4, tollCost: 0, emissions: 1.2 },
  
  { from: 'mg_road', to: 'indira_nagar', distance: 3.8, time: 12, cost: 20, roadType: 'arterial', trafficFactor: 1.3, tollCost: 0, emissions: 0.9 },
  { from: 'indira_nagar', to: 'mg_road', distance: 3.8, time: 12, cost: 20, roadType: 'arterial', trafficFactor: 1.3, tollCost: 0, emissions: 0.9 },
  
  { from: 'mg_road', to: 'cunningham_road', distance: 2.1, time: 8, cost: 15, roadType: 'local', trafficFactor: 1.2, tollCost: 0, emissions: 0.5 },
  { from: 'cunningham_road', to: 'mg_road', distance: 2.1, time: 8, cost: 15, roadType: 'local', trafficFactor: 1.2, tollCost: 0, emissions: 0.5 },

  // Koramangala connections (bidirectional)
  { from: 'koramangala', to: 'btm_layout', distance: 3.5, time: 10, cost: 18, roadType: 'local', trafficFactor: 1.1, tollCost: 0, emissions: 0.8 },
  { from: 'btm_layout', to: 'koramangala', distance: 3.5, time: 10, cost: 18, roadType: 'local', trafficFactor: 1.1, tollCost: 0, emissions: 0.8 },
  
  { from: 'koramangala', to: 'silk_board', distance: 2.8, time: 9, cost: 16, roadType: 'arterial', trafficFactor: 1.5, tollCost: 0, emissions: 0.7 },
  { from: 'silk_board', to: 'koramangala', distance: 2.8, time: 9, cost: 16, roadType: 'arterial', trafficFactor: 1.5, tollCost: 0, emissions: 0.7 },
  
  { from: 'koramangala', to: 'electronic_city', distance: 12.5, time: 35, cost: 60, roadType: 'highway', trafficFactor: 1.2, tollCost: 15, emissions: 2.8 },
  { from: 'electronic_city', to: 'koramangala', distance: 12.5, time: 35, cost: 60, roadType: 'highway', trafficFactor: 1.2, tollCost: 15, emissions: 2.8 },

  // Whitefield connections (bidirectional)
  { from: 'whitefield', to: 'marathahalli', distance: 8.5, time: 20, cost: 40, roadType: 'arterial', trafficFactor: 1.3, tollCost: 0, emissions: 2.0 },
  { from: 'marathahalli', to: 'whitefield', distance: 8.5, time: 20, cost: 40, roadType: 'arterial', trafficFactor: 1.3, tollCost: 0, emissions: 2.0 },
  
  { from: 'whitefield', to: 'indira_nagar', distance: 15.2, time: 40, cost: 75, roadType: 'highway', trafficFactor: 1.1, tollCost: 20, emissions: 3.5 },
  { from: 'indira_nagar', to: 'whitefield', distance: 15.2, time: 40, cost: 75, roadType: 'highway', trafficFactor: 1.1, tollCost: 20, emissions: 3.5 },

  // Electronic City connections (bidirectional)
  { from: 'electronic_city', to: 'btm_layout', distance: 8.2, time: 25, cost: 45, roadType: 'arterial', trafficFactor: 1.3, tollCost: 0, emissions: 1.9 },
  { from: 'btm_layout', to: 'electronic_city', distance: 8.2, time: 25, cost: 45, roadType: 'arterial', trafficFactor: 1.3, tollCost: 0, emissions: 1.9 },
  
  { from: 'electronic_city', to: 'jp_nagar', distance: 6.8, time: 20, cost: 35, roadType: 'local', trafficFactor: 1.2, tollCost: 0, emissions: 1.6 },
  { from: 'jp_nagar', to: 'electronic_city', distance: 6.8, time: 20, cost: 35, roadType: 'local', trafficFactor: 1.2, tollCost: 0, emissions: 1.6 },

  // Hebbal connections (bidirectional)
  { from: 'hebbal', to: 'malleswaram', distance: 4.5, time: 15, cost: 28, roadType: 'arterial', trafficFactor: 1.2, tollCost: 0, emissions: 1.1 },
  { from: 'malleswaram', to: 'hebbal', distance: 4.5, time: 15, cost: 28, roadType: 'arterial', trafficFactor: 1.2, tollCost: 0, emissions: 1.1 },
  
  { from: 'hebbal', to: 'rajajinagar', distance: 6.2, time: 18, cost: 32, roadType: 'local', trafficFactor: 1.3, tollCost: 0, emissions: 1.4 },
  { from: 'rajajinagar', to: 'hebbal', distance: 6.2, time: 18, cost: 32, roadType: 'local', trafficFactor: 1.3, tollCost: 0, emissions: 1.4 },

  // Additional interconnections (bidirectional)
  { from: 'indira_nagar', to: 'marathahalli', distance: 6.8, time: 18, cost: 35, roadType: 'arterial', trafficFactor: 1.4, tollCost: 0, emissions: 1.6 },
  { from: 'marathahalli', to: 'indira_nagar', distance: 6.8, time: 18, cost: 35, roadType: 'arterial', trafficFactor: 1.4, tollCost: 0, emissions: 1.6 },
  
  { from: 'btm_layout', to: 'jayanagar', distance: 2.5, time: 8, cost: 12, roadType: 'local', trafficFactor: 1.1, tollCost: 0, emissions: 0.6 },
  { from: 'jayanagar', to: 'btm_layout', distance: 2.5, time: 8, cost: 12, roadType: 'local', trafficFactor: 1.1, tollCost: 0, emissions: 0.6 },
  
  { from: 'jayanagar', to: 'jp_nagar', distance: 3.2, time: 10, cost: 18, roadType: 'local', trafficFactor: 1.2, tollCost: 0, emissions: 0.7 },
  { from: 'jp_nagar', to: 'jayanagar', distance: 3.2, time: 10, cost: 18, roadType: 'local', trafficFactor: 1.2, tollCost: 0, emissions: 0.7 },
  
  { from: 'jp_nagar', to: 'banashankari', distance: 4.1, time: 12, cost: 22, roadType: 'local', trafficFactor: 1.1, tollCost: 0, emissions: 1.0 },
  { from: 'banashankari', to: 'jp_nagar', distance: 4.1, time: 12, cost: 22, roadType: 'local', trafficFactor: 1.1, tollCost: 0, emissions: 1.0 },
  
  { from: 'malleswaram', to: 'rajajinagar', distance: 2.8, time: 9, cost: 16, roadType: 'local', trafficFactor: 1.2, tollCost: 0, emissions: 0.7 },
  { from: 'rajajinagar', to: 'malleswaram', distance: 2.8, time: 9, cost: 16, roadType: 'local', trafficFactor: 1.2, tollCost: 0, emissions: 0.7 },
  
  { from: 'cunningham_road', to: 'malleswaram', distance: 3.5, time: 12, cost: 20, roadType: 'local', trafficFactor: 1.3, tollCost: 0, emissions: 0.8 },
  { from: 'malleswaram', to: 'cunningham_road', distance: 3.5, time: 12, cost: 20, roadType: 'local', trafficFactor: 1.3, tollCost: 0, emissions: 0.8 },

  // Additional critical connections for better connectivity
  { from: 'silk_board', to: 'btm_layout', distance: 1.8, time: 6, cost: 10, roadType: 'arterial', trafficFactor: 1.4, tollCost: 0, emissions: 0.4 },
  { from: 'btm_layout', to: 'silk_board', distance: 1.8, time: 6, cost: 10, roadType: 'arterial', trafficFactor: 1.4, tollCost: 0, emissions: 0.4 },
  
  { from: 'hebbal', to: 'cunningham_road', distance: 7.5, time: 22, cost: 38, roadType: 'arterial', trafficFactor: 1.3, tollCost: 0, emissions: 1.8 },
  { from: 'cunningham_road', to: 'hebbal', distance: 7.5, time: 22, cost: 38, roadType: 'arterial', trafficFactor: 1.3, tollCost: 0, emissions: 1.8 },
  
  { from: 'marathahalli', to: 'koramangala', distance: 9.2, time: 28, cost: 48, roadType: 'arterial', trafficFactor: 1.5, tollCost: 0, emissions: 2.2 },
  { from: 'koramangala', to: 'marathahalli', distance: 9.2, time: 28, cost: 48, roadType: 'arterial', trafficFactor: 1.5, tollCost: 0, emissions: 2.2 },

  // Cross-city connections
  { from: 'banashankari', to: 'jayanagar', distance: 3.8, time: 11, cost: 20, roadType: 'local', trafficFactor: 1.2, tollCost: 0, emissions: 0.9 },
  { from: 'jayanagar', to: 'banashankari', distance: 3.8, time: 11, cost: 20, roadType: 'local', trafficFactor: 1.2, tollCost: 0, emissions: 0.9 },
];

// Tooltip component
const Tooltip: React.FC<{ content: string; children: React.ReactNode }> = ({ content, children }) => {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div 
      className="relative inline-block"
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
      onFocus={() => setIsVisible(true)}
      onBlur={() => setIsVisible(false)}
    >
      {children}
      {isVisible && (
        <div 
          className="absolute z-50 px-3 py-2 text-sm text-white bg-gray-900 rounded-lg shadow-lg -top-12 left-1/2 transform -translate-x-1/2 w-max max-w-xs"
          role="tooltip"
        >
          {content}
          <div className="absolute w-2 h-2 bg-gray-900 transform rotate-45 left-1/2 -translate-x-1/2 -bottom-1"></div>
        </div>
      )}
    </div>
  );
};

// Segment Detail Modal
const SegmentDetailModal: React.FC<{
  segment: SegmentDetail | null;
  onClose: () => void;
}> = ({ segment, onClose }) => {
  if (!segment) return null;

  const { from, to, edge, segmentNumber } = segment;
  const actualTime = edge.time * edge.trafficFactor;
  const trafficLevel = edge.trafficFactor < 1.2 ? 'Low' : edge.trafficFactor < 1.4 ? 'Moderate' : 'Heavy';
  const emissionsPerKm = (edge.emissions / edge.distance).toFixed(2);

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="segment-detail-title"
    >
      <div 
        className="bg-background rounded-lg shadow-xl max-w-2xl w-full max-h-screen overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 id="segment-detail-title" className="text-2xl font-bold text-primary">
                Segment {segmentNumber} Details
              </h2>
              <p className="text-muted-foreground mt-1">
                {from.name} → {to.name}
              </p>
            </div>
            <Button 
              onClick={onClose} 
              variant="ghost" 
              size="sm"
              aria-label="Close segment details"
            >
              ✕
            </Button>
          </div>

          <div className="space-y-6">
            {/* Route Overview */}
            <div className="bg-muted p-4 rounded-lg">
              <h3 className="font-semibold mb-3">Route Overview</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">From:</span>
                  <div className="font-medium">{from.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {from.type.charAt(0).toUpperCase() + from.type.slice(1)} Area
                  </div>
                </div>
                <div>
                  <span className="text-muted-foreground">To:</span>
                  <div className="font-medium">{to.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {to.type.charAt(0).toUpperCase() + to.type.slice(1)} Area
                  </div>
                </div>
              </div>
            </div>

            {/* Distance & Time Metrics */}
            <div>
              <h3 className="font-semibold mb-3">Distance & Time Metrics</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-blue-50 p-3 rounded-lg text-center">
                  <div className="text-2xl font-bold text-blue-600">{edge.distance.toFixed(1)}</div>
                  <div className="text-xs text-blue-700">Distance (km)</div>
                </div>
                <div className="bg-purple-50 p-3 rounded-lg text-center">
                  <div className="text-2xl font-bold text-purple-600">{edge.time}</div>
                  <div className="text-xs text-purple-700">Base Time (min)</div>
                </div>
                <div className="bg-orange-50 p-3 rounded-lg text-center">
                  <div className="text-2xl font-bold text-orange-600">{actualTime.toFixed(0)}</div>
                  <div className="text-xs text-orange-700">Actual Time (min)</div>
                </div>
                <div className="bg-amber-50 p-3 rounded-lg text-center">
                  <div className="text-2xl font-bold text-amber-600">{edge.trafficFactor.toFixed(1)}x</div>
                  <div className="text-xs text-amber-700">Traffic Factor</div>
                </div>
              </div>
            </div>

            {/* Traffic Conditions */}
            <div>
              <h3 className="font-semibold mb-3">Traffic Conditions</h3>
              <div className="bg-muted p-4 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm">Traffic Level:</span>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    trafficLevel === 'Low' ? 'bg-green-100 text-green-800' :
                    trafficLevel === 'Moderate' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {trafficLevel}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3 mt-3">
                  <div 
                    className={`h-3 rounded-full ${
                      trafficLevel === 'Low' ? 'bg-green-500' :
                      trafficLevel === 'Moderate' ? 'bg-yellow-500' :
                      'bg-red-500'
                    }`}
                    style={{ width: `${Math.min((edge.trafficFactor / 2) * 100, 100)}%` }}
                  ></div>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {trafficLevel === 'Low' ? 'Smooth traffic flow with minimal delays' :
                   trafficLevel === 'Moderate' ? 'Some congestion expected, plan accordingly' :
                   'Heavy congestion, consider alternative routes'}
                </p>
              </div>
            </div>

            {/* Road Information */}
            <div>
              <h3 className="font-semibold mb-3">Road Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-muted p-3 rounded-lg">
                  <div className="text-sm text-muted-foreground mb-1">Road Type</div>
                  <div className="font-medium text-lg capitalize">{edge.roadType}</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {edge.roadType === 'highway' ? 'High-speed, multi-lane road' :
                     edge.roadType === 'arterial' ? 'Major city thoroughfare' :
                     'Local neighborhood road'}
                  </div>
                </div>
                <div className="bg-muted p-3 rounded-lg">
                  <div className="text-sm text-muted-foreground mb-1">Toll Cost</div>
                  <div className="font-medium text-lg">
                    {edge.tollCost > 0 ? `₹${edge.tollCost}` : 'No Toll'}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {edge.tollCost > 0 ? 'Toll charges apply' : 'Free passage'}
                  </div>
                </div>
              </div>
            </div>

            {/* Cost Breakdown */}
            <div>
              <h3 className="font-semibold mb-3">Cost Breakdown</h3>
              <div className="space-y-2">
                <div className="flex justify-between items-center p-2 bg-muted rounded">
                  <span className="text-sm">Base Travel Cost</span>
                  <span className="font-medium">₹{edge.cost.toFixed(0)}</span>
                </div>
                <div className="flex justify-between items-center p-2 bg-muted rounded">
                  <span className="text-sm">Toll Charges</span>
                  <span className="font-medium">₹{edge.tollCost.toFixed(0)}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-green-50 rounded border-2 border-green-200">
                  <span className="text-sm font-semibold text-green-800">Total Segment Cost</span>
                  <span className="font-bold text-lg text-green-600">₹{(edge.cost + edge.tollCost).toFixed(0)}</span>
                </div>
              </div>
            </div>

            {/* Environmental Impact */}
            <div>
              <h3 className="font-semibold mb-3">Environmental Impact</h3>
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-red-800">Total CO₂ Emissions</span>
                  <span className="text-2xl font-bold text-red-600">{edge.emissions.toFixed(2)} kg</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-red-700">Emissions per km</span>
                  <span className="font-medium text-red-600">{emissionsPerKm} kg/km</span>
                </div>
                <p className="text-xs text-red-700 mt-3">
                  Equivalent to approximately {(edge.emissions * 2.3).toFixed(1)} km of tree absorption needed
                </p>
              </div>
            </div>

            {/* Travel Recommendations */}
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <h3 className="font-semibold text-blue-900 mb-2">Travel Recommendations</h3>
              <ul className="text-sm text-blue-800 space-y-1">
                {edge.trafficFactor > 1.4 && (
                  <li>• Consider traveling during off-peak hours to avoid heavy traffic</li>
                )}
                {edge.tollCost > 0 && (
                  <li>• Toll plaza ahead - keep exact change or FASTag ready</li>
                )}
                {edge.roadType === 'highway' && (
                  <li>• Maintain safe speed limits on highway segments</li>
                )}
                {edge.emissions > 2 && (
                  <li>• High emission segment - consider carpooling or public transport</li>
                )}
                <li>• Estimated fuel consumption: {(edge.distance * 0.07).toFixed(2)} liters</li>
              </ul>
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <Button onClick={onClose} className="w-full sm:w-auto">
              Close Details
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Color Legend Component
const ColorLegend: React.FC = () => {
  return (
    <div className="bg-muted p-4 rounded-lg" role="region" aria-label="Metric color legend">
      <h4 className="font-semibold mb-3 text-sm">Metric Color Guide</h4>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-blue-500 rounded" aria-hidden="true"></div>
          <span>Distance</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-purple-500 rounded" aria-hidden="true"></div>
          <span>Time</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-green-500 rounded" aria-hidden="true"></div>
          <span>Cost</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-red-500 rounded" aria-hidden="true"></div>
          <span>Emissions</span>
        </div>
      </div>
    </div>
  );
};

// Adjacency Matrix Component
// 🔹 Adjacency Matrix component — displays matrix for selected metric (distance/time/cost/emissions)
// 🧮 The adjacency matrix is a 2D map: matrix[fromId][toId] = metricValue
const AdjacencyMatrix: React.FC<{
  matrix: { [key: string]: { [key: string]: number } };
  nodeIds: string[];
  metric: string;
}> = ({ matrix, nodeIds, metric }) => {
  const getNodeName = (id: string) => bengaluruNodes.find(n => n.id === id)?.name || id;
  const getMetricUnit = (metric: string) => {
    switch (metric) {
      case 'distance': return 'km';
      case 'time': return 'min';
      case 'cost': return '₹';
      case 'emissions': return 'kg CO₂';
      default: return '';
    }
  };

  const unit = getMetricUnit(metric);

  return (
    <div className="overflow-auto max-h-96" role="table" aria-label={`Adjacency matrix showing ${metric} between locations`}>
      <table className="min-w-full text-xs border-collapse">
        <thead>
          <tr>
            <th className="border p-2 bg-muted font-semibold sticky left-0 z-10">From \\ To</th>
            {nodeIds.map(id => (
              <th key={id} className="border p-2 bg-muted font-semibold min-w-20">
                {getNodeName(id)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {nodeIds.map(fromId => (
            <tr key={fromId}>
              <td className="border p-2 bg-muted font-semibold sticky left-0 z-10">
                {getNodeName(fromId)}
              </td>
              {nodeIds.map(toId => {
                const value = matrix[fromId]?.[toId] ?? Infinity;
                const isConnected = value !== Infinity && value !== 0;
                return (
                  <td
                    key={toId}
                    className={`border p-2 text-center min-w-20 ${
                      isConnected ? 'bg-green-50 text-green-800' : 'bg-gray-50 text-gray-400'
                    }`}
                  >
                    {isConnected ? `${value.toFixed(1)}${unit}` : '∞'}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

// Navigation Instructions Component
const NavigationInstructions: React.FC<{
  instructions: Array<{
    step: number;
    instruction: string;
    distance: number;
    time: number;
    roadType: string;
    traffic: number;
  }>;
  currentStep: number;
  onStepChange: (step: number) => void;
}> = ({ instructions, currentStep, onStepChange }) => {
  return (
    <div className="space-y-4" role="list" aria-label="Turn-by-turn navigation instructions">
      {instructions.map((instr, index) => (
        <div
          key={index}
          className={`p-4 border rounded-lg cursor-pointer transition-colors ${
            index === currentStep ? 'bg-primary/10 border-primary' : 'hover:bg-muted'
          }`}
          onClick={() => onStepChange(index)}
          role="listitem"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onStepChange(index);
            }
          }}
          aria-current={index === currentStep ? 'step' : undefined}
        >
          <div className="flex items-start gap-3">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${
              index === currentStep ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
            }`}>
              {instr.step}
            </div>
            <div className="flex-1">
              <p className="font-medium text-sm">{instr.instruction}</p>
              <div className="flex flex-wrap gap-4 mt-2 text-xs text-muted-foreground">
                {instr.distance > 0 && <span>📏 {instr.distance.toFixed(1)} km</span>}
                {instr.time > 0 && <span>⏱️ {Math.round(instr.time)} min</span>}
                {instr.roadType !== 'start' && <span>🛣️ {instr.roadType}</span>}
                {instr.traffic > 1 && <span>🚦 Traffic: {instr.traffic.toFixed(1)}x</span>}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

// Interactive Graph Explorer Component
// 🔹 Interactive Graph Explorer — SVG-based visualization of nodes and edges
// ⚙️ Exposes callbacks and state for selection, pan/zoom, and highlights the current route.
// 💡 Analogy: think of this as a whiteboard with pins (nodes) and strings (edges). You can zoom/pan the whiteboard.
const GraphExplorer: React.FC<{
  selectedNode: string | null;
  onNodeSelect: (nodeId: string | null) => void;
  zoom: number;
  pan: { x: number; y: number };
  onZoomChange: (zoom: number) => void;
  onPanChange: (pan: { x: number; y: number }) => void;
  navigationRoute: Route | null;
}> = ({ selectedNode, onNodeSelect, zoom, pan, onZoomChange, onPanChange, navigationRoute }) => {
  const svgRef = React.useRef<SVGSVGElement>(null);

  // Calculate positions for nodes (simplified layout)
  const getNodePosition = (node: Node, index: number) => {
    const centerX = 400;
    const centerY = 300;
    const radius = 200;

    const angle = (index / bengaluruNodes.length) * 2 * Math.PI;
    return {
      x: centerX + Math.cos(angle) * radius,
      y: centerY + Math.sin(angle) * radius
    };
  };

  const handleZoom = (delta: number) => {
    const newZoom = Math.max(0.5, Math.min(2, zoom + delta));
    onZoomChange(newZoom);
  };

  const handlePan = (deltaX: number, deltaY: number) => {
    onPanChange({
      x: pan.x + deltaX,
      y: pan.y + deltaY
    });
  };

  return (
    <div className="relative">
      {/* Controls */}
      <div className="flex gap-2 mb-4">
        <Button size="sm" onClick={() => handleZoom(0.1)}>+</Button>
        <Button size="sm" onClick={() => handleZoom(-0.1)}>-</Button>
        <Button size="sm" onClick={() => onPanChange({ x: 0, y: 0 })}>Reset</Button>
        <span className="text-sm text-muted-foreground ml-4">
          Zoom: {(zoom * 100).toFixed(0)}%
        </span>
      </div>

      {/* SVG Graph */}
      <div className="border rounded-lg overflow-hidden bg-white">
        <svg
          ref={svgRef}
          width="800"
          height="600"
          className="block"
          style={{
            transform: `scale(${zoom}) translate(${pan.x}px, ${pan.y}px)`,
            transformOrigin: 'center'
          }}
          role="img"
          aria-label="Interactive graph of Bengaluru locations and connections"
        >
          {/* Edges */}
          {bengaluruEdges.map((edge, index) => {
            const fromNode = bengaluruNodes.find(n => n.id === edge.from);
            const toNode = bengaluruNodes.find(n => n.id === edge.to);
            if (!fromNode || !toNode) return null;

            const fromIndex = bengaluruNodes.indexOf(fromNode);
            const toIndex = bengaluruNodes.indexOf(toNode);
            if (fromIndex === -1 || toIndex === -1) return null;

            const fromPos = getNodePosition(fromNode, fromIndex);
            const toPos = getNodePosition(toNode, toIndex);

            // Highlight edges that are part of the current route path
            const isRouteEdge = navigationRoute?.path.some((nodeId: string, idx: number, arr: string[]) => {
              return idx < arr.length - 1 && ((nodeId === edge.from && arr[idx + 1] === edge.to) || (nodeId === edge.to && arr[idx + 1] === edge.from));
            }) ?? false;

            const isHighlighted = selectedNode === edge.from || selectedNode === edge.to || isRouteEdge;

            return (
              <g key={index}>
                <line
                  x1={fromPos.x}
                  y1={fromPos.y}
                  x2={toPos.x}
                  y2={toPos.y}
                  stroke={isRouteEdge ? "#ef4444" : isHighlighted ? "#3b82f6" : "#e5e7eb"}
                  strokeWidth={isRouteEdge ? 4 : isHighlighted ? 3 : 2}
                  className="cursor-pointer"
                  onClick={() => onNodeSelect(selectedNode === edge.from ? edge.to : edge.from)}
                />
                {/* Edge label */}
                <text
                  x={(fromPos.x + toPos.x) / 2}
                  y={(fromPos.y + toPos.y) / 2}
                  textAnchor="middle"
                  className="text-xs fill-gray-600 pointer-events-none"
                  style={{ fontSize: '10px' }}
                >
                  {edge.distance.toFixed(1)}km
                </text>
              </g>
            );
          })}

          {/* Nodes */}
          {bengaluruNodes.map((node, index) => {
            const pos = getNodePosition(node, index);
            const isSelected = selectedNode === node.id;

            return (
              <g key={node.id}>
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={isSelected ? 12 : 8}
                  fill={isSelected ? "#3b82f6" : "#10b981"}
                  stroke="#fff"
                  strokeWidth={2}
                  className="cursor-pointer hover:stroke-gray-300"
                  onClick={() => onNodeSelect(isSelected ? null : node.id)}
                />
                <text
                  x={pos.x}
                  y={pos.y + (isSelected ? 20 : 16)}
                  textAnchor="middle"
                  className="text-xs font-medium fill-gray-700 pointer-events-none"
                  style={{ fontSize: isSelected ? '12px' : '10px' }}
                >
                  {node.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Node Info Panel */}
      {selectedNode && (
        <div className="mt-4 p-4 bg-muted rounded-lg">
          <h4 className="font-semibold mb-2">
            {bengaluruNodes.find(n => n.id === selectedNode)?.name}
          </h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Type:</span>
              <span className="ml-2 capitalize">
                {bengaluruNodes.find(n => n.id === selectedNode)?.type}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">Connections:</span>
              <span className="ml-2">
                {bengaluruEdges.filter(e => e.from === selectedNode || e.to === selectedNode).length}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function TravelRouteOptimizer() {
  const [sourceLocation, setSourceLocation] = useState('');
  const [destinationLocation, setDestinationLocation] = useState('');
  const [multiStops, setMultiStops] = useState<string[]>([]);
  const [newStop, setNewStop] = useState('');
  const [preferences, setPreferences] = useState<RoutePreferences>({
    prioritizeTime: true,
    prioritizeDistance: false,
    prioritizeCost: false,
    avoidTolls: false,
    avoidHighways: false,
    ecoFriendly: false,
    maxDetour: 20
  });
  const [routes, setRoutes] = useState<Route[]>([]);
  const [selectedAlgorithm, setSelectedAlgorithm] = useState('all');
  const [isCalculating, setIsCalculating] = useState(false);
  const [graphVisualization, setGraphVisualization] = useState<string>('');
  const [activeVisualizationTab, setActiveVisualizationTab] = useState('network');
  const [selectedSegment, setSelectedSegment] = useState<SegmentDetail | null>(null);
  const [isInputPanelCollapsed, setIsInputPanelCollapsed] = useState(false);
  const [highContrastMode, setHighContrastMode] = useState(false);
  const [matrixMetric, setMatrixMetric] = useState<'distance' | 'time' | 'cost' | 'emissions'>('distance');
  const [navigationRoute, setNavigationRoute] = useState<Route | null>(null);
  const [currentNavStep, setCurrentNavStep] = useState(0);
  const [graphSelectedNode, setGraphSelectedNode] = useState<string | null>(null);
  const [graphZoom, setGraphZoom] = useState(1);
  const [graphPan, setGraphPan] = useState({ x: 0, y: 0 });
  const [mlApiHealthy, setMlApiHealthy] = useState(false);
  const [useMlPredictions, setUseMlPredictions] = useState(true);
  const [currentDateTime, setCurrentDateTime] = useState({
    date: new Date().toISOString().split('T')[0],
    time: new Date().toTimeString().slice(0, 5)
  });

  // Enhanced Dijkstra's Algorithm Implementation
  const dijkstra = useCallback((start: string, end: string, preferences: RoutePreferences): Route | null => {
    console.log(`Running Dijkstra from ${start} to ${end}`);
    
    const distances: { [key: string]: number } = {};
    const previous: { [key: string]: string | null } = {};
    const visited: Set<string> = new Set();
    const unvisited: Set<string> = new Set();

    // Initialize distances
    bengaluruNodes.forEach(node => {
      distances[node.id] = node.id === start ? 0 : Infinity;
      previous[node.id] = null;
      unvisited.add(node.id);
    });

    while (unvisited.size > 0) {
      // Find minimum distance unvisited node
      let current: string | null = null;
      let minDistance = Infinity;
      
      unvisited.forEach(node => {
        if (distances[node] < minDistance) {
          minDistance = distances[node];
          current = node;
        }
      });
      
      if (current === null || minDistance === Infinity) break;
      
      unvisited.delete(current);
      visited.add(current);

      if (current === end) break;

      // Check all neighbors
      bengaluruEdges
        .filter(edge => edge.from === current && !visited.has(edge.to))
        .forEach(edge => {
          const weight = calculateEdgeWeight(edge, preferences);
          const alt = distances[current] + weight;
          
          if (alt < distances[edge.to]) {
            distances[edge.to] = alt;
            previous[edge.to] = current;
          }
        });
    }

    // Reconstruct path
    const path: string[] = [];
    let current: string | null = end;
    while (current !== null) {
      path.unshift(current);
      current = previous[current];
    }

    if (path.length === 0 || path[0] !== start) {
      console.log('No path found');
      return null;
    }

    console.log('Path found:', path);
    return calculateRouteMetrics(path, 'Dijkstra');
  }, []);

  // Enhanced A* Algorithm Implementation
  const aStar = useCallback((start: string, end: string, preferences: RoutePreferences): Route | null => {
    console.log(`Running A* from ${start} to ${end}`);
    
    const openSet: Set<string> = new Set([start]);
    const closedSet: Set<string> = new Set();
    const gScore: { [key: string]: number } = {};
    const fScore: { [key: string]: number } = {};
    const previous: { [key: string]: string | null } = {};

    bengaluruNodes.forEach(node => {
      gScore[node.id] = node.id === start ? 0 : Infinity;
      fScore[node.id] = node.id === start ? heuristic(start, end) : Infinity;
      previous[node.id] = null;
    });

    while (openSet.size > 0) {
      // Find node in openSet with lowest fScore
      let current: string | null = null;
      let minFScore = Infinity;
      
      openSet.forEach(node => {
        if (fScore[node] < minFScore) {
          minFScore = fScore[node];
          current = node;
        }
      });
      
      if (current === null) break;
      
      if (current === end) {
        // Reconstruct path
        const path: string[] = [];
        let curr: string | null = end;
        while (curr !== null) {
          path.unshift(curr);
          curr = previous[curr];
        }
        console.log('A* path found:', path);
        return calculateRouteMetrics(path, 'A*');
      }

      openSet.delete(current);
      closedSet.add(current);

      bengaluruEdges
        .filter(edge => edge.from === current && !closedSet.has(edge.to))
        .forEach(edge => {
          const tentativeGScore = gScore[current] + calculateEdgeWeight(edge, preferences);
          
          if (!openSet.has(edge.to)) {
            openSet.add(edge.to);
          } else if (tentativeGScore >= gScore[edge.to]) {
            return;
          }
          
          previous[edge.to] = current;
          gScore[edge.to] = tentativeGScore;
          fScore[edge.to] = gScore[edge.to] + heuristic(edge.to, end);
        });
    }

    console.log('No A* path found');
    return null;
  }, []);

  // Enhanced Traveling Salesman Problem - Nearest Neighbor Heuristic
  const tspNearestNeighbor = useCallback((stops: string[], preferences: RoutePreferences): Route | null => {
    console.log('Running TSP for stops:', stops);
    
    if (stops.length < 2) return null;

    // Try different starting points for better optimization
    let bestRoute: Route | null = null;
    let bestCost = Infinity;

    for (let startIdx = 0; startIdx < Math.min(stops.length, 3); startIdx++) {
      const startStop = stops[startIdx];
      const remainingStops = stops.filter((_, idx) => idx !== startIdx);
      
      let unvisited = new Set(remainingStops);
      let current = startStop;
      let path = [current];
      let totalMetrics = { distance: 0, time: 0, cost: 0, emissions: 0 };
      let validRoute = true;

      while (unvisited.size > 0 && validRoute) {
        let nearest: string | null = null;
        let minWeight = Infinity;

        // Find nearest unvisited node
        unvisited.forEach(node => {
          const edge = bengaluruEdges.find(e => e.from === current && e.to === node);
          if (edge) {
            const weight = calculateEdgeWeight(edge, preferences);
            if (weight < minWeight) {
              minWeight = weight;
              nearest = node;
            }
          }
        });

        if (nearest) {
          path.push(nearest);
          unvisited.delete(nearest);
          
          const edge = bengaluruEdges.find(e => e.from === current && e.to === nearest);
          if (edge) {
            totalMetrics.distance += edge.distance;
            totalMetrics.time += edge.time * edge.trafficFactor;
            totalMetrics.cost += edge.cost + edge.tollCost;
            totalMetrics.emissions += edge.emissions;
          }
          
          current = nearest;
        } else {
          validRoute = false;
          break;
        }
      }

      if (validRoute && path.length === stops.length) {
        const routeCost = totalMetrics.time + totalMetrics.distance + totalMetrics.cost;
        if (routeCost < bestCost) {
          bestCost = routeCost;
          bestRoute = {
            path,
            totalDistance: totalMetrics.distance,
            totalTime: totalMetrics.time,
            totalCost: totalMetrics.cost,
            totalEmissions: totalMetrics.emissions,
            algorithm: 'TSP (Nearest Neighbor)',
            waypoints: path.map(id => bengaluruNodes.find(n => n.id === id)!).filter(Boolean)
          };
        }
      }
    }

    console.log('TSP route found:', bestRoute?.path);
    return bestRoute;
  }, []);

  // Heuristic function for A* (Euclidean distance)
  const heuristic = (nodeA: string, nodeB: string): number => {
    const nodeAData = bengaluruNodes.find(n => n.id === nodeA);
    const nodeBData = bengaluruNodes.find(n => n.id === nodeB);
    
    if (!nodeAData || !nodeBData) return Infinity;
    
    const dx = nodeAData.lat - nodeBData.lat;
    const dy = nodeAData.lng - nodeBData.lng;
    return Math.sqrt(dx * dx + dy * dy) * 111; // Convert to approximate km
  };

  // Check ML API health on component mount
  useEffect(() => {
    const checkHealth = async () => {
      const healthy = await TrafficAPI.healthCheck();
      setMlApiHealthy(healthy);
      if (!healthy) {
        console.warn('ML API is not available. Using static traffic factors.');
      }
    };
    checkHealth();
  }, []);

  // Enhanced edge weight calculation with ML predictions
  const calculateEdgeWeightWithML = async (
    edge: Edge, 
    prefs: RoutePreferences,
    date: string,
    time: string
  ): Promise<number> => {
    let weight = 1;
    let mlTrafficFactor = edge.trafficFactor; // Default to static factor

    // Try to get ML prediction if enabled and API is healthy
    if (useMlPredictions && mlApiHealthy) {
      try {
        const prediction = await safePredict(date, time, edge.from);
        mlTrafficFactor = prediction.traffic_factor;
      } catch (error) {
        console.warn('ML prediction failed, using static factor:', error);
      }
    }

    let factors = 0;
    
    if (prefs.prioritizeTime) {
      weight += edge.time * mlTrafficFactor * 0.5;
      factors++;
    }
    if (prefs.prioritizeDistance) {
      weight += edge.distance * 2;
      factors++;
    }
    if (prefs.prioritizeCost) {
      weight += (edge.cost + edge.tollCost) * 0.1;
      factors++;
    }
    if (prefs.ecoFriendly) {
      weight += edge.emissions * 5;
      factors++;
    }
    
    if (factors === 0) {
      weight = edge.time * mlTrafficFactor * 0.3 + edge.distance * 0.5 + (edge.cost + edge.tollCost) * 0.05;
    }
    
    if (prefs.avoidTolls && edge.tollCost > 0) {
      weight *= 10;
    }
    if (prefs.avoidHighways && edge.roadType === 'highway') {
      weight *= 3;
    }
    
    return Math.max(weight, 0.1);
  };

  // Original edge weight calculation (fallback - synchronous version)
  const calculateEdgeWeight = (edge: Edge, prefs: RoutePreferences): number => {
    let baseWeight = 1;
    let factorCount = 0;
    
    if (prefs.prioritizeTime) {
      baseWeight += edge.time * edge.trafficFactor * 0.5;
      factorCount++;
    }
    if (prefs.prioritizeDistance) {
      baseWeight += edge.distance * 2;
      factorCount++;
    }
    if (prefs.prioritizeCost) {
      baseWeight += (edge.cost + edge.tollCost) * 0.1;
      factorCount++;
    }
    if (prefs.ecoFriendly) {
      baseWeight += edge.emissions * 5;
      factorCount++;
    }
    
    if (factorCount === 0) {
      baseWeight = edge.time * edge.trafficFactor * 0.3 + edge.distance * 0.5 + (edge.cost + edge.tollCost) * 0.05;
    }
    
    if (prefs.avoidTolls && edge.tollCost > 0) {
      baseWeight *= 10;
    }
    if (prefs.avoidHighways && edge.roadType === 'highway') {
      baseWeight *= 3;
    }
    
    return Math.max(baseWeight, 0.1);
  };

  // Calculate route metrics
  const calculateRouteMetrics = (path: string[], algorithm: string): Route => {
    let totalDistance = 0;
    let totalTime = 0;
    let totalCost = 0;
    let totalEmissions = 0;

    for (let i = 0; i < path.length - 1; i++) {
      const edge = bengaluruEdges.find(e => e.from === path[i] && e.to === path[i + 1]);
      if (edge) {
        totalDistance += edge.distance;
        totalTime += edge.time * edge.trafficFactor;
        totalCost += edge.cost + edge.tollCost;
        totalEmissions += edge.emissions;
      }
    }

    return {
      path,
      totalDistance,
      totalTime,
      totalCost,
      totalEmissions,
      algorithm,
      waypoints: path.map(id => bengaluruNodes.find(n => n.id === id)!).filter(Boolean)
    };
  };

  // Handle segment click
  const handleSegmentClick = (route: Route, segmentIndex: number) => {
    if (segmentIndex >= route.waypoints.length - 1) return;
    
    const from = route.waypoints[segmentIndex];
    const to = route.waypoints[segmentIndex + 1];
    const edge = bengaluruEdges.find(e => e.from === from.id && e.to === to.id);
    
    if (edge) {
      setSelectedSegment({
        from,
        to,
        edge,
        segmentNumber: segmentIndex + 1
      });
    }
  };

  // Enhanced route calculation with error handling and validation
  const calculateRoutes = async () => {
    if (!sourceLocation || !destinationLocation) {
      console.log('Missing source or destination');
      return;
    }
    
    if (sourceLocation === destinationLocation) {
      console.log('Source and destination are the same');
      return;
    }
    
    console.log(`Calculating routes from ${sourceLocation} to ${destinationLocation}`);
    console.log('Multi-stops:', multiStops);
    console.log('Preferences:', preferences);
    
    setIsCalculating(true);
    const newRoutes: Route[] = [];

    try {
      // Single destination routes
      if (multiStops.length === 0) {
        if (selectedAlgorithm === 'all' || selectedAlgorithm === 'dijkstra') {
          const dijkstraRoute = dijkstra(sourceLocation, destinationLocation, preferences);
          if (dijkstraRoute) {
            newRoutes.push(dijkstraRoute);
            console.log('Dijkstra route added');
          }
        }

        if (selectedAlgorithm === 'all' || selectedAlgorithm === 'astar') {
          const astarRoute = aStar(sourceLocation, destinationLocation, preferences);
          if (astarRoute) {
            newRoutes.push(astarRoute);
            console.log('A* route added');
          }
        }
      } else {
        // Multi-stop routes using TSP
        const allStops = [sourceLocation, ...multiStops, destinationLocation];
        console.log('All stops for TSP:', allStops);
        
        if (selectedAlgorithm === 'all' || selectedAlgorithm === 'tsp') {
          const tspRoute = tspNearestNeighbor(allStops, preferences);
          if (tspRoute) {
            newRoutes.push(tspRoute);
            console.log('TSP route added');
          }
        }
      }

      console.log(`Found ${newRoutes.length} routes`);
      setRoutes(newRoutes);
      
      if (newRoutes.length > 0) {
        generateGraphVisualization(newRoutes[0]);
      }
      
    } catch (error) {
      console.error('Error calculating routes:', error);
    } finally {
      setIsCalculating(false);
    }
  };

  // Generate ASCII graph visualization
  const generateGraphVisualization = (route: Route) => {
    if (!route) return;

    let viz = `Route Visualization (${route.algorithm}):\n\n`;

    route.waypoints.forEach((waypoint, index) => {
      viz += `${index === 0 ? 'START' : index === route.waypoints.length - 1 ? 'END' : 'STOP'}: ${waypoint.name}\n`;

      if (index < route.waypoints.length - 1) {
        const edge = bengaluruEdges.find(e =>
          e.from === waypoint.id && e.to === route.waypoints[index + 1].id
        );

        if (edge) {
          viz += `  ↓ ${edge.distance.toFixed(1)}km, ${(edge.time * edge.trafficFactor).toFixed(0)}min\n`;
          viz += `    ${edge.roadType.toUpperCase()}, Traffic: ${edge.trafficFactor}x\n`;
        }
      }
    });

    setGraphVisualization(viz);
  };

  // Generate adjacency matrix
  const generateAdjacencyMatrix = useCallback(() => {
    const matrix: { [key: string]: { [key: string]: number } } = {};
    const nodeIds = bengaluruNodes.map(n => n.id);

    // Initialize matrix with infinity
    nodeIds.forEach(fromId => {
      matrix[fromId] = {};
      nodeIds.forEach(toId => {
        matrix[fromId][toId] = fromId === toId ? 0 : Infinity;
      });
    });

    // Fill matrix with edge data
    bengaluruEdges.forEach(edge => {
      let value = 0;
      switch (matrixMetric) {
        case 'distance':
          value = edge.distance;
          break;
        case 'time':
          value = edge.time * edge.trafficFactor;
          break;
        case 'cost':
          value = edge.cost + edge.tollCost;
          break;
        case 'emissions':
          value = edge.emissions;
          break;
      }
      matrix[edge.from] ??= {};
      matrix[edge.from][edge.to] = value;
    });

    return { matrix, nodeIds };
  }, [matrixMetric]);

  // Generate turn-by-turn navigation instructions
  const generateNavigationInstructions = useCallback((route: Route) => {
    if (!route || route.waypoints.length < 2) return [];

    const instructions: Array<{
      step: number;
      instruction: string;
      distance: number;
      time: number;
      roadType: string;
      traffic: number;
    }> = [];

    route.waypoints.forEach((waypoint, index) => {
      if (index === 0) {
        instructions.push({
          step: 1,
          instruction: `Start at ${waypoint.name}`,
          distance: 0,
          time: 0,
          roadType: 'start',
          traffic: 1
        });
      } else {
        const prevWaypoint = route.waypoints[index - 1];
        const edge = bengaluruEdges.find(e => e.from === prevWaypoint.id && e.to === waypoint.id);

        if (edge) {
          const direction = getDirection(prevWaypoint, waypoint);
          const instruction = index === route.waypoints.length - 1
            ? `Arrive at ${waypoint.name}`
            : `Continue ${direction} to ${waypoint.name}`;

          instructions.push({
            step: index + 1,
            instruction,
            distance: edge.distance,
            time: edge.time * edge.trafficFactor,
            roadType: edge.roadType,
            traffic: edge.trafficFactor
          });
        }
      }
    });

    return instructions;
  }, []);

  // Get direction between two points (simplified)
  const getDirection = (from: Node, to: Node): string => {
    const latDiff = to.lat - from.lat;
    const lngDiff = to.lng - from.lng;

    if (Math.abs(latDiff) > Math.abs(lngDiff)) {
      return latDiff > 0 ? 'north' : 'south';
    } else {
      return lngDiff > 0 ? 'east' : 'west';
    }
  };

  const addMultiStop = () => {
    if (newStop && !multiStops.includes(newStop)) {
      setMultiStops([...multiStops, newStop]);
      setNewStop('');
    }
  };

  const removeMultiStop = (stop: string) => {
    setMultiStops(multiStops.filter(s => s !== stop));
  };

  // Keyboard navigation handler
  const handleTabKeyDown = (e: React.KeyboardEvent, tabName: string) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setActiveVisualizationTab(tabName);
    }
  };

  return (
    <div className={`min-h-screen ${highContrastMode ? 'bg-black text-white' : 'bg-background'} p-2 sm:p-4`}>
      <div className="max-w-7xl mx-auto">
        {/* Accessibility Controls */}
        <div className="flex justify-end mb-4" role="toolbar" aria-label="Accessibility controls">
          <Button
            onClick={() => setHighContrastMode(!highContrastMode)}
            variant="outline"
            size="sm"
            aria-label={highContrastMode ? 'Disable high contrast mode' : 'Enable high contrast mode'}
            aria-pressed={highContrastMode}
          >
            {highContrastMode ? 'Normal Contrast' : 'High Contrast'}
          </Button>
        </div>

        {/* Header */}
        <header className="text-center mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-primary mb-2">
            Travel Route Optimizer
          </h1>
          <p className="text-sm sm:text-base md:text-lg text-muted-foreground">
            Advanced Graph Theory-Based Navigation System
          </p>
          <div className="flex flex-wrap justify-center gap-2 mt-4">
            <span className="bg-primary text-primary-foreground px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm">
              Dijkstra's Algorithm
            </span>
            <span className="bg-secondary text-secondary-foreground px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm">
              A* Search
            </span>
            <span className="bg-accent text-accent-foreground px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm">
              TSP Optimization
            </span>
          </div>
        </header>

        <div className="grid lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Input Panel - Collapsible on Mobile */}
          <Card className="lg:col-span-1">
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Route Configuration</CardTitle>
                  <CardDescription className="text-xs sm:text-sm">Configure your journey parameters</CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="lg:hidden"
                  onClick={() => setIsInputPanelCollapsed(!isInputPanelCollapsed)}
                  aria-label={isInputPanelCollapsed ? 'Expand input panel' : 'Collapse input panel'}
                  aria-expanded={!isInputPanelCollapsed}
                >
                  {isInputPanelCollapsed ? '▼' : '▲'}
                </Button>
              </div>
            </CardHeader>
            <CardContent className={`space-y-4 sm:space-y-6 ${isInputPanelCollapsed ? 'hidden lg:block' : ''}`}>
              {/* Location Selection */}
              <div className="space-y-4" role="group" aria-label="Location selection">
                <div>
                  <Label htmlFor="source">Source Location</Label>
                  <Select value={sourceLocation} onValueChange={setSourceLocation}>
                    <SelectTrigger id="source" aria-label="Select source location">
                      <SelectValue placeholder="Select source" />
                    </SelectTrigger>
                    <SelectContent>
                      {bengaluruNodes.map(node => (
                        <SelectItem key={node.id} value={node.id}>
                          {node.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="destination">Destination Location</Label>
                  <Select value={destinationLocation} onValueChange={setDestinationLocation}>
                    <SelectTrigger id="destination" aria-label="Select destination location">
                      <SelectValue placeholder="Select destination" />
                    </SelectTrigger>
                    <SelectContent>
                      {bengaluruNodes.map(node => (
                        <SelectItem key={node.id} value={node.id}>
                          {node.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Multi-Stop Configuration */}
              <div className="space-y-3" role="group" aria-label="Multi-stop routing">
                <Label>Multi-Stop Routing</Label>
                <div className="flex gap-2">
                  <Select value={newStop} onValueChange={setNewStop}>
                    <SelectTrigger className="flex-1" aria-label="Add intermediate stop">
                      <SelectValue placeholder="Add intermediate stop" />
                    </SelectTrigger>
                    <SelectContent>
                      {bengaluruNodes
                        .filter(node => 
                          node.id !== sourceLocation && 
                          node.id !== destinationLocation &&
                          !multiStops.includes(node.id)
                        )
                        .map(node => (
                          <SelectItem key={node.id} value={node.id}>
                            {node.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <Button 
                    onClick={addMultiStop} 
                    size="sm"
                    aria-label="Add selected stop to route"
                  >
                    Add
                  </Button>
                </div>
                
                {multiStops.length > 0 && (
                  <div className="space-y-2" role="list" aria-label="Added stops">
                    {multiStops.map(stop => (
                      <div key={stop} className="flex items-center justify-between bg-muted p-2 rounded" role="listitem">
                        <span className="text-sm">
                          {bengaluruNodes.find(n => n.id === stop)?.name}
                        </span>
                        <Button 
                          onClick={() => removeMultiStop(stop)}
                          variant="ghost" 
                          size="sm"
                          aria-label={`Remove ${bengaluruNodes.find(n => n.id === stop)?.name} from route`}
                        >
                          Remove
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Algorithm Selection */}
              <div>
                <Label htmlFor="algorithm">Algorithm Selection</Label>
                <Select value={selectedAlgorithm} onValueChange={setSelectedAlgorithm}>
                  <SelectTrigger id="algorithm" aria-label="Select routing algorithm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Algorithms</SelectItem>
                    <SelectItem value="dijkstra">Dijkstra's Algorithm</SelectItem>
                    <SelectItem value="astar">A* Search</SelectItem>
                    <SelectItem value="tsp">TSP (Multi-Stop)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Optimization Preferences */}
              <fieldset className="space-y-3">
                <legend className="text-sm font-medium">Route Preferences</legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={preferences.prioritizeTime}
                      onChange={(e) => setPreferences({
                        ...preferences,
                        prioritizeTime: e.target.checked
                      })}
                      className="w-4 h-4"
                      aria-label="Minimize travel time"
                    />
                    <span className="text-sm">Minimize Time</span>
                  </label>
                  
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={preferences.prioritizeDistance}
                      onChange={(e) => setPreferences({
                        ...preferences,
                        prioritizeDistance: e.target.checked
                      })}
                      className="w-4 h-4"
                      aria-label="Minimize travel distance"
                    />
                    <span className="text-sm">Minimize Distance</span>
                  </label>
                  
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={preferences.prioritizeCost}
                      onChange={(e) => setPreferences({
                        ...preferences,
                        prioritizeCost: e.target.checked
                      })}
                      className="w-4 h-4"
                      aria-label="Minimize travel cost"
                    />
                    <span className="text-sm">Minimize Cost</span>
                  </label>
                  
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={preferences.ecoFriendly}
                      onChange={(e) => setPreferences({
                        ...preferences,
                        ecoFriendly: e.target.checked
                      })}
                      className="w-4 h-4"
                      aria-label="Prioritize eco-friendly routes with lower emissions"
                    />
                    <span className="text-sm">Eco-Friendly</span>
                  </label>
                  
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={preferences.avoidTolls}
                      onChange={(e) => setPreferences({
                        ...preferences,
                        avoidTolls: e.target.checked
                      })}
                      className="w-4 h-4"
                      aria-label="Avoid toll roads"
                    />
                    <span className="text-sm">Avoid Tolls</span>
                  </label>
                  
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={preferences.avoidHighways}
                      onChange={(e) => setPreferences({
                        ...preferences,
                        avoidHighways: e.target.checked
                      })}
                      className="w-4 h-4"
                      aria-label="Avoid highways"
                    />
                    <span className="text-sm">Avoid Highways</span>
                  </label>
                </div>
              </fieldset>

              <Button 
                onClick={calculateRoutes} 
                className="w-full min-h-12 sm:min-h-0"
                disabled={isCalculating || !sourceLocation || !destinationLocation}
                aria-label="Calculate optimal routes"
                aria-busy={isCalculating}
              >
                {isCalculating ? 'Calculating Routes...' : 'Optimize Route'}
              </Button>

              {/* ML API Status */}
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">ML Predictions:</span>
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${mlApiHealthy ? 'bg-green-500' : 'bg-red-500'}`} />
                  <span className={mlApiHealthy ? 'text-green-600' : 'text-red-600'}>
                    {mlApiHealthy ? 'Active' : 'Offline'}
                  </span>
                  <label className="flex items-center gap-1 ml-2">
                    <input
                      type="checkbox"
                      checked={useMlPredictions}
                      onChange={(e) => setUseMlPredictions(e.target.checked)}
                      disabled={!mlApiHealthy}
                      className="w-3 h-3"
                    />
                    <span>Use ML</span>
                  </label>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Traffic Prediction Panel */}
          {sourceLocation && (
            <TrafficPrediction 
              location={sourceLocation}
              onPredictionUpdate={(prediction) => {
                console.log('Traffic prediction updated:', prediction);
              }}
            />
          )}

          {/* Results Panel */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Optimization Results</CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                {routes.length > 0 ? `Found ${routes.length} optimized route(s)` : 'Configure and calculate routes to see results'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {routes.length > 0 ? (
                <div className="space-y-4 sm:space-y-6">
                  {/* Color Legend */}
                  <ColorLegend />

                  {routes.map((route, index) => (
                    <Card key={index} className="border-2 border-primary/20">
                      <CardHeader>
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                          <CardTitle className="text-base sm:text-lg">{route.algorithm}</CardTitle>
                          <div className="flex flex-wrap gap-2">
                            <Tooltip content="Total distance traveled in kilometers">
                              <span className="bg-blue-500 text-white px-2 py-1 rounded text-xs cursor-help">
                                {route.totalDistance.toFixed(1)} km
                              </span>
                            </Tooltip>
                            <Tooltip content="Estimated travel time including traffic conditions">
                              <span className="bg-purple-500 text-white px-2 py-1 rounded text-xs cursor-help">
                                {route.totalTime.toFixed(0)} min
                              </span>
                            </Tooltip>
                            <Tooltip content="Total travel cost including tolls and fuel">
                              <span className="bg-green-500 text-white px-2 py-1 rounded text-xs cursor-help">
                                ₹{route.totalCost.toFixed(0)}
                              </span>
                            </Tooltip>
                            <Tooltip content="CO2 emissions in kilograms for this route">
                              <span className="bg-red-500 text-white px-2 py-1 rounded text-xs cursor-help">
                                {route.totalEmissions.toFixed(1)} kg CO₂
                              </span>
                            </Tooltip>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="grid md:grid-cols-2 gap-4">
                          {/* Route Path - Now Clickable */}
                          <div>
                            <h4 className="font-semibold mb-2 text-sm sm:text-base">Route Path (Click for Details)</h4>
                            <div className="space-y-1" role="list" aria-label="Route waypoints">
                              {route.waypoints.map((waypoint, idx) => (
                                <div key={idx}>
                                  <button
                                    onClick={() => handleSegmentClick(route, idx)}
                                    disabled={idx === route.waypoints.length - 1}
                                    className={`w-full text-left flex items-center gap-2 text-sm p-2 rounded transition-colors ${
                                      idx < route.waypoints.length - 1 
                                        ? 'hover:bg-muted cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary' 
                                        : 'cursor-default'
                                    }`}
                                    role="listitem"
                                    aria-label={`${idx === 0 ? 'Start' : idx === route.waypoints.length - 1 ? 'End' : 'Stop'} at ${waypoint.name}${idx < route.waypoints.length - 1 ? '. Click for segment details' : ''}`}
                                  >
                                    <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs flex-shrink-0">
                                      {idx + 1}
                                    </span>
                                    <span className="flex-1">{waypoint.name}</span>
                                    {idx === 0 && <span className="text-green-600 text-xs">(Start)</span>}
                                    {idx === route.waypoints.length - 1 && <span className="text-red-600 text-xs">(End)</span>}
                                    {idx < route.waypoints.length - 1 && <span className="text-muted-foreground text-xs">▶</span>}
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Route Metrics with Tooltips */}
                          <div>
                            <h4 className="font-semibold mb-2 text-sm sm:text-base">Route Metrics</h4>
                            <div className="grid grid-cols-2 gap-2 text-sm">
                              <Tooltip content="Total distance of the route in kilometers">
                                <div className="bg-blue-50 p-2 rounded cursor-help">
                                  <div className="font-medium text-blue-800">Distance</div>
                                  <div className="text-blue-600">{route.totalDistance.toFixed(1)} km</div>
                                </div>
                              </Tooltip>
                              <Tooltip content="Estimated travel time including traffic delays">
                                <div className="bg-purple-50 p-2 rounded cursor-help">
                                  <div className="font-medium text-purple-800">Time</div>
                                  <div className="text-purple-600">{Math.floor(route.totalTime / 60)}h {Math.round(route.totalTime % 60)}m</div>
                                </div>
                              </Tooltip>
                              <Tooltip content="Total cost including fuel and toll charges">
                                <div className="bg-green-50 p-2 rounded cursor-help">
                                  <div className="font-medium text-green-800">Cost</div>
                                  <div className="text-green-600">₹{route.totalCost.toFixed(0)}</div>
                                </div>
                              </Tooltip>
                              <Tooltip content="Carbon dioxide emissions in kilograms for this route">
                                <div className="bg-red-50 p-2 rounded cursor-help">
                                  <div className="font-medium text-red-800">CO₂</div>
                                  <div className="text-red-600">{route.totalEmissions.toFixed(1)} kg</div>
                                </div>
                              </Tooltip>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}

                  {/* Enhanced Route Visualization */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Route Visualization</CardTitle>
                      <p className="text-xs sm:text-sm text-muted-foreground">Graph-based route representation with interactive charts</p>
                      <div 
                        className="flex flex-wrap gap-2 mt-4" 
                        role="tablist" 
                        aria-label="Visualization tabs"
                      >
                        <Button
                          variant={activeVisualizationTab === 'network' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setActiveVisualizationTab('network')}
                          onKeyDown={(e) => handleTabKeyDown(e, 'network')}
                          role="tab"
                          aria-selected={activeVisualizationTab === 'network'}
                          aria-controls="network-panel"
                          tabIndex={activeVisualizationTab === 'network' ? 0 : -1}
                          className="text-xs sm:text-sm min-h-10 sm:min-h-0"
                        >
                          Network Graph
                        </Button>
                        <Button
                          variant={activeVisualizationTab === 'metrics' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setActiveVisualizationTab('metrics')}
                          onKeyDown={(e) => handleTabKeyDown(e, 'metrics')}
                          role="tab"
                          aria-selected={activeVisualizationTab === 'metrics'}
                          aria-controls="metrics-panel"
                          tabIndex={activeVisualizationTab === 'metrics' ? 0 : -1}
                          className="text-xs sm:text-sm min-h-10 sm:min-h-0"
                        >
                          Metrics Chart
                        </Button>
                        <Button
                          variant={activeVisualizationTab === 'compare' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setActiveVisualizationTab('compare')}
                          onKeyDown={(e) => handleTabKeyDown(e, 'compare')}
                          role="tab"
                          aria-selected={activeVisualizationTab === 'compare'}
                          aria-controls="compare-panel"
                          tabIndex={activeVisualizationTab === 'compare' ? 0 : -1}
                          className="text-xs sm:text-sm min-h-10 sm:min-h-0"
                        >
                          Compare Routes
                        </Button>
                        <Button
                          variant={activeVisualizationTab === 'matrix' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setActiveVisualizationTab('matrix')}
                          onKeyDown={(e) => handleTabKeyDown(e, 'matrix')}
                          role="tab"
                          aria-selected={activeVisualizationTab === 'matrix'}
                          aria-controls="matrix-panel"
                          tabIndex={activeVisualizationTab === 'matrix' ? 0 : -1}
                          className="text-xs sm:text-sm min-h-10 sm:min-h-0"
                        >
                          Adjacency Matrix
                        </Button>
                        <Button
                          variant={activeVisualizationTab === 'navigation' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setActiveVisualizationTab('navigation')}
                          onKeyDown={(e) => handleTabKeyDown(e, 'navigation')}
                          role="tab"
                          aria-selected={activeVisualizationTab === 'navigation'}
                          aria-controls="navigation-panel"
                          tabIndex={activeVisualizationTab === 'navigation' ? 0 : -1}
                          className="text-xs sm:text-sm min-h-10 sm:min-h-0"
                        >
                          Navigation
                        </Button>
                        <Button
                          variant={activeVisualizationTab === 'graph' ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setActiveVisualizationTab('graph')}
                          onKeyDown={(e) => handleTabKeyDown(e, 'graph')}
                          role="tab"
                          aria-selected={activeVisualizationTab === 'graph'}
                          aria-controls="graph-panel"
                          tabIndex={activeVisualizationTab === 'graph' ? 0 : -1}
                          className="text-xs sm:text-sm min-h-10 sm:min-h-0"
                        >
                          Graph Explorer
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {activeVisualizationTab === 'network' && graphVisualization && (
                        <div 
                          className="space-y-4"
                          role="tabpanel"
                          id="network-panel"
                          aria-labelledby="network-tab"
                        >
                          <pre className="bg-muted p-3 sm:p-4 rounded text-xs overflow-auto font-mono">
                            {graphVisualization}
                          </pre>
                        </div>
                      )}

                      {activeVisualizationTab === 'metrics' && routes.length > 0 && (
                        <div 
                          className="space-y-4 sm:space-y-6"
                          role="tabpanel"
                          id="metrics-panel"
                          aria-labelledby="metrics-tab"
                        >
                          {/* Summary Cards */}
                          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                            <Tooltip content="Total distance of the route">
                              <div className="bg-muted p-3 sm:p-4 rounded text-center cursor-help">
                                <div className="text-xl sm:text-2xl font-bold text-blue-600">{routes[0].totalDistance.toFixed(1)}</div>
                                <div className="text-xs sm:text-sm text-muted-foreground">Distance (km)</div>
                              </div>
                            </Tooltip>
                            <Tooltip content="Estimated travel time with current traffic">
                              <div className="bg-muted p-3 sm:p-4 rounded text-center cursor-help">
                                <div className="text-xl sm:text-2xl font-bold text-purple-600">{Math.round(routes[0].totalTime)}</div>
                                <div className="text-xs sm:text-sm text-muted-foreground">Time (min)</div>
                              </div>
                            </Tooltip>
                            <Tooltip content="Total cost including fuel and tolls">
                              <div className="bg-accent p-3 sm:p-4 rounded text-center cursor-help">
                                <div className="text-xl sm:text-2xl font-bold text-accent-foreground">₹{Math.round(routes[0].totalCost)}</div>
                                <div className="text-xs sm:text-sm text-muted-foreground">Cost</div>
                              </div>
                            </Tooltip>
                            <Tooltip content="Carbon dioxide emissions for this journey">
                              <div className="bg-destructive/10 p-3 sm:p-4 rounded text-center cursor-help">
                                <div className="text-xl sm:text-2xl font-bold text-destructive">{routes[0].totalEmissions.toFixed(1)}</div>
                                <div className="text-xs sm:text-sm text-muted-foreground">CO₂ (kg)</div>
                              </div>
                            </Tooltip>
                          </div>

                          {/* Optimization Display */}
                          <div className="space-y-4">
                            <div>
                              <h4 className="font-semibold text-base sm:text-lg mb-2">
                                Optimized for: {preferences.prioritizeTime ? 'Time' : preferences.prioritizeDistance ? 'Distance' : preferences.prioritizeCost ? 'Cost' : preferences.ecoFriendly ? 'Emissions' : 'Balanced'} 
                                {preferences.prioritizeTime ? ' (min)' : preferences.prioritizeDistance ? ' (km)' : preferences.prioritizeCost ? ' (₹)' : preferences.ecoFriendly ? ' (kg CO₂)' : ''}
                              </h4>
                              <div className="text-2xl sm:text-3xl font-bold text-primary">
                                {preferences.prioritizeTime ? Math.round(routes[0].totalTime) : 
                                 preferences.prioritizeDistance ? routes[0].totalDistance.toFixed(1) :
                                 preferences.prioritizeCost ? Math.round(routes[0].totalCost) :
                                 preferences.ecoFriendly ? routes[0].totalEmissions.toFixed(1) :
                                 Math.round(routes[0].totalTime)}
                              </div>
                            </div>

                            {/* Interactive Progress Bars with Tooltips */}
                            <div className="space-y-4" role="group" aria-label="Route metrics visualization">
                              <Tooltip content={`Distance: ${routes[0].totalDistance.toFixed(1)} kilometers`}>
                                <div className="space-y-2 cursor-help">
                                  <div className="flex justify-between">
                                    <span className="text-xs sm:text-sm font-medium">Distance (km)</span>
                                    <span className="text-xs sm:text-sm text-muted-foreground">{routes[0].totalDistance.toFixed(1)}</span>
                                  </div>
                                  <div className="w-full bg-muted rounded-full h-3">
                                    <div 
                                      className="bg-blue-500 h-3 rounded-full flex items-center justify-end pr-2 transition-all duration-300"
                                      style={{ width: `${Math.min((routes[0].totalDistance / 50) * 100, 100)}%` }}
                                      role="progressbar"
                                      aria-valuenow={routes[0].totalDistance}
                                      aria-valuemin={0}
                                      aria-valuemax={50}
                                      aria-label={`Distance: ${routes[0].totalDistance.toFixed(1)} kilometers`}
                                    >
                                      <span className="text-xs text-white font-medium">{routes[0].totalDistance.toFixed(1)}</span>
                                    </div>
                                  </div>
                                </div>
                              </Tooltip>

                              <Tooltip content={`Travel time: ${Math.round(routes[0].totalTime)} minutes including traffic`}>
                                <div className="space-y-2 cursor-help">
                                  <div className="flex justify-between">
                                    <span className="text-xs sm:text-sm font-medium">Time (min)</span>
                                    <span className="text-xs sm:text-sm text-muted-foreground">{Math.round(routes[0].totalTime)}</span>
                                  </div>
                                  <div className="w-full bg-muted rounded-full h-3">
                                    <div 
                                      className="bg-purple-500 h-3 rounded-full flex items-center justify-end pr-2 transition-all duration-300"
                                      style={{ width: `${Math.min((routes[0].totalTime / 120) * 100, 100)}%` }}
                                      role="progressbar"
                                      aria-valuenow={routes[0].totalTime}
                                      aria-valuemin={0}
                                      aria-valuemax={120}
                                      aria-label={`Time: ${Math.round(routes[0].totalTime)} minutes`}
                                    >
                                      <span className="text-xs text-white font-medium">{Math.round(routes[0].totalTime)}</span>
                                    </div>
                                  </div>
                                </div>
                              </Tooltip>

                              <Tooltip content={`Total cost: ₹${Math.round(routes[0].totalCost)} including tolls`}>
                                <div className="space-y-2 cursor-help">
                                  <div className="flex justify-between">
                                    <span className="text-xs sm:text-sm font-medium">Cost (₹)</span>
                                    <span className="text-xs sm:text-sm text-muted-foreground">{Math.round(routes[0].totalCost)}</span>
                                  </div>
                                  <div className="w-full bg-muted rounded-full h-3">
                                    <div 
                                      className="bg-green-500 h-3 rounded-full flex items-center justify-end pr-2 transition-all duration-300"
                                      style={{ width: `${Math.min((routes[0].totalCost / 500) * 100, 100)}%` }}
                                      role="progressbar"
                                      aria-valuenow={routes[0].totalCost}
                                      aria-valuemin={0}
                                      aria-valuemax={500}
                                      aria-label={`Cost: ₹${Math.round(routes[0].totalCost)}`}
                                    >
                                      <span className="text-xs text-white font-medium">{Math.round(routes[0].totalCost)}</span>
                                    </div>
                                  </div>
                                </div>
                              </Tooltip>

                              <Tooltip content={`CO2 emissions: ${routes[0].totalEmissions.toFixed(1)} kilograms`}>
                                <div className="space-y-2 cursor-help">
                                  <div className="flex justify-between">
                                    <span className="text-xs sm:text-sm font-medium">Emission (kg CO₂)</span>
                                    <span className="text-xs sm:text-sm text-muted-foreground">{routes[0].totalEmissions.toFixed(1)}</span>
                                  </div>
                                  <div className="w-full bg-muted rounded-full h-3">
                                    <div 
                                      className="bg-red-500 h-3 rounded-full flex items-center justify-end pr-2 transition-all duration-300"
                                      style={{ width: `${Math.min((routes[0].totalEmissions / 20) * 100, 100)}%` }}
                                      role="progressbar"
                                      aria-valuenow={routes[0].totalEmissions}
                                      aria-valuemin={0}
                                      aria-valuemax={20}
                                      aria-label={`Emissions: ${routes[0].totalEmissions.toFixed(1)} kilograms CO2`}
                                    >
                                      <span className="text-xs text-white font-medium">{routes[0].totalEmissions.toFixed(1)}</span>
                                    </div>
                                  </div>
                                </div>
                              </Tooltip>
                            </div>
                          </div>
                        </div>
                      )}

                      {activeVisualizationTab === 'compare' && routes.length > 1 && (
                        <div 
                          className="space-y-4 sm:space-y-6"
                          role="tabpanel"
                          id="compare-panel"
                          aria-labelledby="compare-tab"
                        >
                          <div className="text-center">
                            <h3 className="text-base sm:text-lg font-semibold mb-2">Algorithm Performance Comparison</h3>
                            <p className="text-xs sm:text-sm text-muted-foreground">Compare different routing algorithms side by side</p>
                          </div>
                          
                          {/* Comparison Grid */}
                          <div className="grid gap-4">
                            {routes.map((route, index) => (
                              <Card key={index} className="p-3 sm:p-4">
                                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-2">
                                  <h4 className="font-semibold text-base sm:text-lg">{route.algorithm}</h4>
                                  <div className="flex gap-2">
                                    <span className={`px-2 py-1 rounded text-xs ${index === 0 ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                                      {index === 0 ? 'Best' : `+${((route.totalTime / routes[0].totalTime - 1) * 100).toFixed(0)}%`}
                                    </span>
                                  </div>
                                </div>
                                
                                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 text-sm">
                                  <Tooltip content="Route distance comparison">
                                    <div className="text-center cursor-help">
                                      <div className="font-bold text-lg text-blue-600">{route.totalDistance.toFixed(1)}</div>
                                      <div className="text-muted-foreground text-xs">Distance (km)</div>
                                      <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                                        <div 
                                          className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
                                          style={{ width: `${(route.totalDistance / Math.max(...routes.map(r => r.totalDistance))) * 100}%` }}
                                          role="progressbar"
                                          aria-label={`${route.algorithm} distance: ${route.totalDistance.toFixed(1)} km`}
                                        ></div>
                                      </div>
                                    </div>
                                  </Tooltip>
                                  
                                  <Tooltip content="Travel time comparison">
                                    <div className="text-center cursor-help">
                                      <div className="font-bold text-lg text-purple-600">{Math.round(route.totalTime)}</div>
                                      <div className="text-muted-foreground text-xs">Time (min)</div>
                                      <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                                        <div 
                                          className="bg-purple-600 h-2 rounded-full transition-all duration-300" 
                                          style={{ width: `${(route.totalTime / Math.max(...routes.map(r => r.totalTime))) * 100}%` }}
                                          role="progressbar"
                                          aria-label={`${route.algorithm} time: ${Math.round(route.totalTime)} minutes`}
                                        ></div>
                                      </div>
                                    </div>
                                  </Tooltip>
                                  
                                  <Tooltip content="Cost comparison">
                                    <div className="text-center cursor-help">
                                      <div className="font-bold text-lg text-green-600">₹{Math.round(route.totalCost)}</div>
                                      <div className="text-muted-foreground text-xs">Cost</div>
                                      <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                                        <div 
                                          className="bg-green-600 h-2 rounded-full transition-all duration-300" 
                                          style={{ width: `${(route.totalCost / Math.max(...routes.map(r => r.totalCost))) * 100}%` }}
                                          role="progressbar"
                                          aria-label={`${route.algorithm} cost: ₹${Math.round(route.totalCost)}`}
                                        ></div>
                                      </div>
                                    </div>
                                  </Tooltip>
                                  
                                  <Tooltip content="Emissions comparison">
                                    <div className="text-center cursor-help">
                                      <div className="font-bold text-lg text-red-600">{route.totalEmissions.toFixed(1)}</div>
                                      <div className="text-muted-foreground text-xs">CO₂ (kg)</div>
                                      <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                                        <div 
                                          className="bg-red-600 h-2 rounded-full transition-all duration-300" 
                                          style={{ width: `${(route.totalEmissions / Math.max(...routes.map(r => r.totalEmissions))) * 100}%` }}
                                          role="progressbar"
                                          aria-label={`${route.algorithm} emissions: ${route.totalEmissions.toFixed(1)} kg CO2`}
                                        ></div>
                                      </div>
                                    </div>
                                  </Tooltip>
                                </div>

                                {/* Route Path Preview */}
                                <div className="mt-4 pt-4 border-t">
                                  <div className="text-xs sm:text-sm font-medium mb-2">Route Path:</div>
                                  <div className="flex flex-wrap gap-1">
                                    {route.waypoints.map((waypoint, idx) => (
                                      <span key={idx} className="inline-flex items-center gap-1">
                                        <span className="bg-primary text-primary-foreground px-2 py-1 rounded text-xs">
                                          {waypoint.name}
                                        </span>
                                        {idx < route.waypoints.length - 1 && <span className="text-muted-foreground">→</span>}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              </Card>
                            ))}
                          </div>

                          {/* Best Route Recommendation */}
                          {routes.length > 0 && (
                            <Card className="bg-green-50 border-green-200">
                              <CardContent className="pt-4 sm:pt-6">
                                <h4 className="font-semibold text-green-800 mb-2 text-sm sm:text-base">🏆 Recommended Route</h4>
                                <p className="text-xs sm:text-sm text-green-700">
                                  Based on your preferences, <strong>{routes[0].algorithm}</strong> provides the best balance of 
                                  {preferences.prioritizeTime ? ' time efficiency' : preferences.prioritizeDistance ? ' distance optimization' : preferences.prioritizeCost ? ' cost effectiveness' : preferences.ecoFriendly ? ' environmental impact' : ' overall performance'}.
                                </p>
                                <div className="mt-3 flex flex-wrap gap-2 sm:gap-4 text-xs sm:text-sm">
                                  <span>🚗 {routes[0].totalDistance.toFixed(1)} km</span>
                                  <span>⏱️ {Math.round(routes[0].totalTime)} min</span>
                                  <span>💰 ₹{Math.round(routes[0].totalCost)}</span>
                                  <span>🌱 {routes[0].totalEmissions.toFixed(1)} kg CO₂</span>
                                </div>
                              </CardContent>
                            </Card>
                          )}
                        </div>
                      )}

                      {/* Adjacency Matrix Tab */}
                      {activeVisualizationTab === 'matrix' && (
                        <div
                          className="space-y-4"
                          role="tabpanel"
                          id="matrix-panel"
                          aria-labelledby="matrix-tab"
                        >
                          <div className="flex items-center justify-between">
                            <h3 className="text-base sm:text-lg font-semibold">Adjacency Matrix</h3>
                            <Select value={matrixMetric} onValueChange={(value: 'distance' | 'time' | 'cost' | 'emissions') => setMatrixMetric(value)}>
                              <SelectTrigger className="w-32">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="distance">Distance</SelectItem>
                                <SelectItem value="time">Time</SelectItem>
                                <SelectItem value="cost">Cost</SelectItem>
                                <SelectItem value="emissions">Emissions</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <p className="text-xs sm:text-sm text-muted-foreground">
                            Matrix showing {matrixMetric} between all location pairs. Green cells indicate direct connections.
                          </p>
                          <AdjacencyMatrix
                            matrix={generateAdjacencyMatrix().matrix}
                            nodeIds={generateAdjacencyMatrix().nodeIds}
                            metric={matrixMetric}
                          />
                        </div>
                      )}

                      {/* Navigation Instructions Tab */}
                      {activeVisualizationTab === 'navigation' && (
                        <div
                          className="space-y-4"
                          role="tabpanel"
                          id="navigation-panel"
                          aria-labelledby="navigation-tab"
                        >
                          {routes.length > 0 ? (
                            <>
                              <div className="flex items-center justify-between">
                                <h3 className="text-base sm:text-lg font-semibold">Turn-by-Turn Navigation</h3>
                                <Select
                                  value={navigationRoute ? navigationRoute.algorithm : routes[0]?.algorithm || ''}
                                  onValueChange={(value) => {
                                    const route = routes.find(r => r.algorithm === value);
                                    if (route) {
                                      setNavigationRoute(route);
                                      setCurrentNavStep(0);
                                    }
                                  }}
                                >
                                  <SelectTrigger className="w-48">
                                    <SelectValue placeholder="Select route" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {routes.map(route => (
                                      <SelectItem key={route.algorithm} value={route.algorithm}>
                                        {route.algorithm}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <NavigationInstructions
                                instructions={generateNavigationInstructions(navigationRoute || routes[0])}
                                currentStep={currentNavStep}
                                onStepChange={setCurrentNavStep}
                              />
                            </>
                          ) : (
                            <div className="text-center py-8 text-muted-foreground">
                              <p className="text-xs sm:text-sm">Calculate routes to see navigation instructions</p>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Graph Explorer Tab */}
                      {activeVisualizationTab === 'graph' && (
                        <div
                          className="space-y-4"
                          role="tabpanel"
                          id="graph-panel"
                          aria-labelledby="graph-tab"
                        >
                          <h3 className="text-base sm:text-lg font-semibold">Interactive Graph Explorer</h3>
                          <p className="text-xs sm:text-sm text-muted-foreground">
                            Explore the Bengaluru road network graph. Click nodes to see connections and details.
                          </p>
                          <GraphExplorer
                            selectedNode={graphSelectedNode}
                            onNodeSelect={setGraphSelectedNode}
                            zoom={graphZoom}
                            pan={graphPan}
                            onZoomChange={setGraphZoom}
                            onPanChange={setGraphPan}
                            navigationRoute={navigationRoute || routes[0] || null}
                          />
                        </div>
                      )}

                      {((activeVisualizationTab === 'network' && !graphVisualization) ||
                        (activeVisualizationTab === 'metrics' && routes.length === 0) ||
                        (activeVisualizationTab === 'compare' && routes.length < 2) ||
                        (activeVisualizationTab === 'matrix') ||
                        (activeVisualizationTab === 'navigation' && routes.length === 0) ||
                        (activeVisualizationTab === 'graph')) && (
                        <div className="text-center py-8 text-muted-foreground">
                          <p className="text-xs sm:text-sm">
                            {activeVisualizationTab === 'network' ? 'Calculate routes to see network visualization' :
                             activeVisualizationTab === 'metrics' ? 'Calculate routes to see metrics chart' :
                             activeVisualizationTab === 'compare' ? 'Calculate multiple routes to compare algorithms' :
                             activeVisualizationTab === 'navigation' ? 'Calculate routes to see navigation instructions' :
                             activeVisualizationTab === 'graph' ? 'Explore the Bengaluru road network graph' :
                             'Select a visualization tab'}
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Quick Statistics Overview */}
                  {routes.length > 0 && (
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base sm:text-lg">Route Statistics Summary</CardTitle>
                        <CardDescription className="text-xs sm:text-sm">Key metrics for calculated routes</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                          <Tooltip content="Shortest route distance found">
                            <div className="text-center p-3 sm:p-4 bg-blue-50 rounded-lg cursor-help">
                              <div className="text-xl sm:text-2xl font-bold text-blue-600">
                                {routes.reduce((min, route) => Math.min(min, route.totalDistance), Infinity).toFixed(1)}
                              </div>
                              <div className="text-xs sm:text-sm text-blue-700">Shortest Distance (km)</div>
                            </div>
                          </Tooltip>
                          <Tooltip content="Fastest route time found">
                            <div className="text-center p-3 sm:p-4 bg-purple-50 rounded-lg cursor-help">
                              <div className="text-xl sm:text-2xl font-bold text-purple-600">
                                {Math.round(routes.reduce((min, route) => Math.min(min, route.totalTime), Infinity))}
                              </div>
                              <div className="text-xs sm:text-sm text-purple-700">Fastest Time (min)</div>
                            </div>
                          </Tooltip>
                          <Tooltip content="Most economical route cost">
                            <div className="text-center p-3 sm:p-4 bg-green-50 rounded-lg cursor-help">
                              <div className="text-xl sm:text-2xl font-bold text-green-600">
                                ₹{Math.round(routes.reduce((min, route) => Math.min(min, route.totalCost), Infinity))}
                              </div>
                              <div className="text-xs sm:text-sm text-green-700">Lowest Cost</div>
                            </div>
                          </Tooltip>
                          <Tooltip content="Most eco-friendly route emissions">
                            <div className="text-center p-3 sm:p-4 bg-red-50 rounded-lg cursor-help">
                              <div className="text-xl sm:text-2xl font-bold text-red-600">
                                {routes.reduce((min, route) => Math.min(min, route.totalEmissions), Infinity).toFixed(1)}
                              </div>
                              <div className="text-xs sm:text-sm text-red-700">Lowest Emissions (kg)</div>
                            </div>
                          </Tooltip>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <p className="text-sm sm:text-base">Select source and destination locations to calculate optimal routes</p>
                  <p className="text-xs sm:text-sm mt-2">
                    This system uses advanced graph theory algorithms including Dijkstra's algorithm, 
                    A* search, and Traveling Salesman Problem solutions for optimal route planning.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Algorithm Information */}
        <div className="grid md:grid-cols-3 gap-4 sm:gap-6 mt-6 sm:mt-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">Dijkstra's Algorithm</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Finds the shortest path between nodes in a weighted graph. 
                Guarantees optimal solution for single-source shortest paths. 
                Time complexity: O(V² + E).
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">A* Search</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Uses heuristic function to guide search toward the goal. 
                More efficient than Dijkstra for point-to-point routing. 
                Optimal with admissible heuristic.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">TSP Optimization</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Solves multi-stop routing using nearest neighbor heuristic. 
                Optimizes route visiting all waypoints exactly once. 
                Essential for delivery and tour planning.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* System Features */}
        <Card className="mt-6 sm:mt-8">
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">System Capabilities</CardTitle>
            <CardDescription className="text-xs sm:text-sm">Comprehensive travel route optimization features</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
              <div className="text-center p-3 sm:p-4 border rounded">
                <div className="font-semibold text-primary text-sm">Multi-Criteria</div>
                <div className="text-xs text-muted-foreground">Time, Distance, Cost, Emissions</div>
              </div>
              <div className="text-center p-3 sm:p-4 border rounded">
                <div className="font-semibold text-primary text-sm">Real-Time</div>
                <div className="text-xs text-muted-foreground">Traffic & Road Conditions</div>
              </div>
              <div className="text-center p-3 sm:p-4 border rounded">
                <div className="font-semibold text-primary text-sm">Multi-Stop</div>
                <div className="text-xs text-muted-foreground">TSP-Based Optimization</div>
              </div>
              <div className="text-center p-3 sm:p-4 border rounded">
                <div className="font-semibold text-primary text-sm">Customizable</div>
                <div className="text-xs text-muted-foreground">User Preferences</div>
              </div>
              <div className="text-center p-3 sm:p-4 border rounded">
                <div className="font-semibold text-primary text-sm">Sustainable</div>
                <div className="text-xs text-muted-foreground">Eco-Friendly Routes</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Screen Reader Announcements */}
        <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {isCalculating && 'Calculating optimal routes, please wait...'}
          {routes.length > 0 && !isCalculating && `Found ${routes.length} optimized route${routes.length > 1 ? 's' : ''}`}
        </div>
      </div>

      {/* Segment Detail Modal */}
      <SegmentDetailModal 
        segment={selectedSegment} 
        onClose={() => setSelectedSegment(null)} 
      />
    </div>
  );
}