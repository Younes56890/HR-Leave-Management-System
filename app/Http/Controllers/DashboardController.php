<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\User;
use Inertia\Inertia;
use App\Models\LeaveRequest;

class DashboardController extends Controller
{
    public function index()
{
    $user = auth()->user();

    if ($user->role === 'employee') {
        $requests = LeaveRequest::where('user_id', $user->id)->get();
        
        return Inertia::render('Dashboard/Employee', [
            'requests' => $requests,
            'auth' => ['user' => $user],
            'flash' => [
                'success' => session('success'),
                'error' => session('error'),
            ],
        ]);
    }
     if ($user->role === 'manager') {
            // Get all requests that this manager needs to see
            // This includes requests from their team members AND their own requests
            $requests = LeaveRequest::with(['user:id,name,email,departement', 'validator:id,name'])
                ->where(function($query) use ($user) {
                    // Manager's own requests
                    $query->where('user_id', $user->id)
                          // OR requests from team members (if manager_id field exists)
                          ->orWhereHas('user', function($subQuery) use ($user) {
                              $subQuery->where('manager_id', $user->id);
                          });
                })
                ->latest()
                ->get();

            return Inertia::render('Dashboard/Manager', [
                'requests' => $requests,
                'auth' => ['user' => $user],
                'flash' => [
                    'success' => session('success'),
                    'error' => session('error'),
                ],
            ]);
        }
    if ($user->role === 'rh') {
        $requests = LeaveRequest::with(['user:id,name,email,departement', 'validator:id,name'])
    ->latest()
    ->get();
            
        $users = User::select('id', 'name', 'email', 'departement', 'role', 'status', 'phone')
            ->get();
            
        $analytics = [
            'total_requests' => $requests->count(),
            'pending_requests' => $requests->where('status', 'pending')->count(),
            'approval_rate' => $requests->count() > 0 ? 
                round(($requests->where('status', 'approved')->count() / $requests->count()) * 100, 2) : 0,
            'active_employees' => $users->where('status', 'active')->count(),
            'departments' => $users->groupBy('departement')->map->count()
        ];

        return Inertia::render('Dashboard/Rh', [
            'requests' => $requests,
            'users' => $users,
            'analytics' => $analytics,
            'flash' => [
                'success' => session('success'),
                'error' => session('error'),
            ],
        ]);
    }

        return redirect('/')->with('error', 'Rôle non reconnu');
    }
}
