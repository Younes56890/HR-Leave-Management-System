<?php

namespace App\Http\Controllers;
use App\Models\LeaveRequest;
use App\Models\User;
use Illuminate\Http\Request;
use Carbon\Carbon;

class AnalyticsController extends Controller
{
    /**
     * Generate analytics report
     */
    public function generate(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'type' => 'required|in:summary,detailed,department,trends',
            'timeframe' => 'required|in:week,month,quarter,year',
            'department' => 'nullable|in:all,IT,RH,VENTES'
        ]);

        if ($validator->fails()) {
            return back()->withErrors($validator);
        }

        try {
            $data = $this->getAnalyticsData($request->timeframe, $request->department);
            $reportData = $this->generateReportData($data, $request->type);

            return back()->with([
                'success' => 'Rapport généré avec succès',
                'report_data' => $reportData
            ]);
            
        } catch (\Exception $e) {
            \Log::error('Analytics generation failed', [
                'error' => $e->getMessage(),
                'user_id' => auth()->id()
            ]);
            
            return back()->withErrors(['error' => 'Erreur lors de la génération du rapport']);
        }
    }

    /**
     * Export analytics data
     */
    public function export(Request $request)
    {
        $format = $request->get('format', 'csv');
        $timeframe = $request->get('timeframe', 'month');
        $department = $request->get('department', 'all');

        try {
            $data = $this->getAnalyticsData($timeframe, $department);
            
            switch ($format) {
                case 'csv':
                    return $this->exportCSV($data);
                case 'excel':
                    return $this->exportExcel($data);
                case 'pdf':
                    return $this->exportPDF($data);
                default:
                    return response()->json(['error' => 'Format non supporté'], 400);
            }
            
        } catch (\Exception $e) {
            \Log::error('Analytics export failed', [
                'error' => $e->getMessage(),
                'format' => $format,
                'user_id' => auth()->id()
            ]);
            
            return response()->json(['error' => 'Erreur lors de l\'export'], 500);
        }
    }

    /**
     * Get analytics data based on timeframe and department
     */
    private function getAnalyticsData($timeframe, $department)
    {
        $startDate = $this->getStartDate($timeframe);
        
        $query = LeaveRequest::with('user')
            ->where('created_at', '>=', $startDate);

        if ($department && $department !== 'all') {
            $query->whereHas('user', function($q) use ($department) {
                $q->where('departement', $department);
            });
        }

        $requests = $query->get();
        $users = User::when($department && $department !== 'all', function($q) use ($department) {
            $q->where('departement', $department);
        })->get();

        return [
            'requests' => $requests,
            'users' => $users,
            'timeframe' => $timeframe,
            'department' => $department,
            'start_date' => $startDate,
            'end_date' => now()
        ];
    }

    /**
     * Get start date based on timeframe
     */
    private function getStartDate($timeframe)
    {
        switch ($timeframe) {
            case 'week':
                return Carbon::now()->subWeek();
            case 'month':
                return Carbon::now()->subMonth();
            case 'quarter':
                return Carbon::now()->subQuarter();
            case 'year':
                return Carbon::now()->subYear();
            default:
                return Carbon::now()->subMonth();
        }
    }

    /**
     * Generate structured report data
     */
    private function generateReportData($data, $type)
    {
        $requests = $data['requests'];
        
        return [
            'summary' => [
                'total_requests' => $requests->count(),
                'approved' => $requests->where('status', 'approved')->count(),
                'rejected' => $requests->where('status', 'rejected')->count(),
                'pending' => $requests->where('status', 'pending')->count(),
                'approval_rate' => $requests->count() > 0 ? 
                    round(($requests->where('status', 'approved')->count() / $requests->count()) * 100, 2) : 0
            ],
            'by_department' => $this->getDataByDepartment($requests),
            'by_month' => $this->getDataByMonth($requests),
            'trends' => $this->calculateTrends($requests)
        ];
    }

    /**
     * Get data grouped by department
     */
    private function getDataByDepartment($requests)
    {
        return $requests->groupBy(function($request) {
            return $request->user->departement ?? 'Unknown';
        })->map(function($deptRequests) {
            return [
                'total' => $deptRequests->count(),
                'approved' => $deptRequests->where('status', 'approved')->count(),
                'rejected' => $deptRequests->where('status', 'rejected')->count(),
                'pending' => $deptRequests->where('status', 'pending')->count()
            ];
        });
    }

    /**
     * Get data grouped by month
     */
    private function getDataByMonth($requests)
    {
        return $requests->groupBy(function($request) {
            return Carbon::parse($request->created_at)->format('Y-m');
        })->map(function($monthRequests) {
            return [
                'total' => $monthRequests->count(),
                'approved' => $monthRequests->where('status', 'approved')->count(),
                'rejected' => $monthRequests->where('status', 'rejected')->count(),
                'pending' => $monthRequests->where('status', 'pending')->count()
            ];
        });
    }

    /**
     * Calculate trends
     */
    private function calculateTrends($requests)
    {
        $thisMonth = $requests->filter(function($request) {
            return Carbon::parse($request->created_at)->isCurrentMonth();
        })->count();

        $lastMonth = $requests->filter(function($request) {
            return Carbon::parse($request->created_at)->isLastMonth();
        })->count();

        $growthRate = $lastMonth > 0 ? round((($thisMonth - $lastMonth) / $lastMonth) * 100, 2) : 0;

        return [
            'this_month' => $thisMonth,
            'last_month' => $lastMonth,
            'growth_rate' => $growthRate
        ];
    }

    /**
     * Export data as CSV
     */
    private function exportCSV($data)
    {
        $requests = $data['requests'];
        
        $csvData = [];
        $csvData[] = ['Date', 'Employé', 'Département', 'Type', 'Début', 'Fin', 'Statut', 'Jours'];
        
        foreach ($requests as $request) {
            $csvData[] = [
                $request->created_at->format('Y-m-d'),
                $request->user->name ?? 'N/A',
                $request->user->departement ?? 'N/A',
                $request->leave_type,
                $request->start_date,
                $request->end_date,
                $request->status,
                $this->calculateLeaveDays($request->start_date, $request->end_date)
            ];
        }

        $filename = 'analytics_' . date('Y-m-d_H-i-s') . '.csv';
        
        $headers = [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => 'attachment; filename="' . $filename . '"'
        ];

        $callback = function() use ($csvData) {
            $file = fopen('php://output', 'w');
            foreach ($csvData as $row) {
                fputcsv($file, $row);
            }
            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }

    /**
     * Calculate leave days
     */
    private function calculateLeaveDays($startDate, $endDate)
    {
        $start = Carbon::parse($startDate);
        $end = Carbon::parse($endDate);
        return $start->diffInDays($end) + 1;
    }
}
