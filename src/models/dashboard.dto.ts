import { z } from 'zod';
import {
  GetDashboardStatsSchema,
  GetRecentMovementsSchema,
} from '../validations/dashboard.validation';

export type GetDashboardStatsQuery = z.infer<typeof GetDashboardStatsSchema>['query'];

export type GetRecentMovementsQuery = z.infer<typeof GetRecentMovementsSchema>['query'];

export interface OverviewStats {
  totalProducts: number;
  totalStock: number;
  lowStockCount: number;
  outOfStockCount: number;
}

export interface MovementStats {
  totalInbound: number;
  totalOutbound: number;
  netMovement: number;
}

export interface TopProduct {
  id: string;
  name: string;
  sku: string;
  totalMovement: number;
}

export interface CategoryDistribution {
  categoryName: string;
  productCount: number;
  totalStock: number;
}

export interface DashboardStatsResponse {
  overview: OverviewStats;
  movements: MovementStats;
  topProducts: TopProduct[];
  categoryDistribution: CategoryDistribution[];
}
