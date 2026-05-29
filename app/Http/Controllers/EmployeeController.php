<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Illuminate\Support\Facades\Log;

class EmployeeController extends Controller
{
    /**
     * Display employee management page
     */
   

    /**
     * Store a new employee
     */
    public function store(Request $request)
    {
        Log::info('EmployeeController@store called with data:', $request->all());
        
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'departement' => 'required|in:IT,RH,VENTES',
            'role' => 'required|in:employee,manager,rh',
            'phone' => 'nullable|string|max:20',
            'adresse' => 'nullable|string|max:500',
        ]);

        if ($validator->fails()) {
            Log::warning('Validation failed:', $validator->errors()->toArray());
            return back()->withErrors($validator)->with('error', 'Erreur de validation');
        }

        try {
            $employee = User::create([
                'name' => $request->name,
                'email' => $request->email,
                'password' => Hash::make('password123'), // Default password
                'departement' => $request->departement,
                'role' => $request->role,
                'phone' => $request->phone,
                'adresse' => $request->adresse,
                'status' => 'active',
                'email_verified_at' => now(),
            ]);

            Log::info('Employee created successfully:', ['id' => $employee->id, 'name' => $employee->name]);
            return back()->with('success', 'Employé créé avec succès');

        } catch (\Exception $e) {
            Log::error('Error creating employee: ' . $e->getMessage());
            return back()->with('error', 'Erreur lors de la création: ' . $e->getMessage());
        }
    }

    /**
     * Update an existing employee
     */
    public function update(Request $request, $employeeId)
    {
        Log::info("EmployeeController@update called for employee ID: {$employeeId}", $request->all());
        
        try {
            $employee = User::findOrFail($employeeId);
            
            $validator = Validator::make($request->all(), [
                'name' => 'required|string|max:255',
                'email' => [
                    'required',
                    'string',
                    'email',
                    'max:255',
                    Rule::unique('users')->ignore($employee->id)
                ],
                'departement' => 'required|in:IT,RH,VENTES',
                'role' => 'required|in:employee,manager,rh',
                'phone' => 'nullable|string|max:20',
                'adresse' => 'nullable|string|max:500',
            ]);

            if ($validator->fails()) {
                Log::warning('Validation failed for update:', $validator->errors()->toArray());
                return back()->withErrors($validator)->with('error', 'Erreur de validation');
            }

            $employee->update([
                'name' => $request->name,
                'email' => $request->email,
                'departement' => $request->departement,
                'role' => $request->role,
                'phone' => $request->phone,
                'adresse' => $request->adresse,
            ]);

            Log::info('Employee updated successfully:', ['id' => $employee->id]);
            return back()->with('success', 'Employé mis à jour avec succès');

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            Log::error("Employee not found: {$employeeId}");
            return back()->with('error', 'Employé introuvable');
        } catch (\Exception $e) {
            Log::error('Error updating employee: ' . $e->getMessage());
            return back()->with('error', 'Erreur lors de la mise à jour: ' . $e->getMessage());
        }
    }

    /**
     * Delete an employee
     */
    public function destroy($employeeId)
    {
        Log::info("EmployeeController@destroy called for employee ID: {$employeeId}");
        
        try {
            $employee = User::findOrFail($employeeId);
            $employeeName = $employee->name;
            
            $employee->delete();
            
            Log::info("Employee deleted successfully: {$employeeName}");
            return back()->with('success', 'Employé supprimé avec succès');

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            Log::error("Employee not found for deletion: {$employeeId}");
            return back()->with('error', 'Employé introuvable');
        } catch (\Exception $e) {
            Log::error('Error deleting employee: ' . $e->getMessage());
            return back()->with('error', 'Erreur lors de la suppression: ' . $e->getMessage());
        }
    }

    /**
     * Toggle employee status (Activate/Deactivate)
     */
    public function toggleStatus($employeeId)
    {
        Log::info("EmployeeController@toggleStatus called for employee ID: {$employeeId}");
        
        try {
            $employee = User::findOrFail($employeeId);
            $oldStatus = $employee->status;
            $newStatus = $employee->status === 'active' ? 'inactive' : 'active';
            
            $employee->update(['status' => $newStatus]);

            Log::info("Employee status changed: {$employee->name} from {$oldStatus} to {$newStatus}");
            
            $message = $newStatus === 'active' ? 'Employé activé' : 'Employé désactivé';
            return back()->with('success', $message);

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            Log::error("Employee not found for status toggle: {$employeeId}");
            return back()->with('error', 'Employé introuvable');
        } catch (\Exception $e) {
            Log::error('Error toggling employee status: ' . $e->getMessage());
            return back()->with('error', 'Erreur lors du changement de statut: ' . $e->getMessage());
        }
    }

    /**
     * Search employees
     */
    public function search(Request $request)
    {
        Log::info('EmployeeController@search called with params:', $request->all());
        
        try {
            $query = User::query();

            if ($request->has('search') && $request->search) {
                $search = $request->search;
                $query->where(function($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                      ->orWhere('email', 'like', "%{$search}%");
                });
            }

            if ($request->has('department') && $request->department !== 'all') {
                $query->where('departement', $request->department);
            }

            if ($request->has('status') && $request->status !== 'all') {
                $query->where('status', $request->status);
            }

            $employees = $query->orderBy('name')->get();
            
            Log::info('Search completed, found ' . $employees->count() . ' employees');
            return response()->json($employees);
            
        } catch (\Exception $e) {
            Log::error('Error in employee search: ' . $e->getMessage());
            return response()->json(['error' => 'Erreur lors de la recherche'], 500);
        }
    }

    /**
     * Test route to verify controller is working
     */
    public function test()
    {
        Log::info('EmployeeController@test called - Controller is working!');
        return response()->json([
            'message' => 'EmployeeController is working!',
            'timestamp' => now(),
            'user_count' => User::count()
        ]);
    }
}