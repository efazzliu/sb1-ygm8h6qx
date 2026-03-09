'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { supabase, Invoice } from '@/lib/supabase';
import { ProtectedRoute } from '@/components/protected-route';
import { BottomNav } from '@/components/bottom-nav';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FileText, CircleCheck as CheckCircle, Clock, CirclePlus as PlusCircle, CreditCard as Edit, Users, Package, ChartBar as BarChart3, LogOut } from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
  const { user, profile, signOut } = useAuth();
  const [stats, setStats] = useState({
    total: 0,
    paid: 0,
    pending: 0,
    overdue: 0,
  });
  const [recentInvoices, setRecentInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      const { data: invoices, error } = await supabase
        .from('invoices')
        .select('*, clients(*)')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const total = invoices?.length || 0;
      const paid = invoices?.filter((inv) => inv.status === 'paid').length || 0;
      const pending = invoices?.filter((inv) => inv.status === 'pending').length || 0;
      const overdue = invoices?.filter((inv) => inv.status === 'overdue').length || 0;

      setStats({ total, paid, pending, overdue });
      setRecentInvoices(invoices?.slice(0, 6) || []);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    {
      icon: PlusCircle,
      label: 'Create Invoice',
      href: '/create-invoice',
      color: 'bg-blue-500 hover:bg-blue-600',
    },
    {
      icon: Edit,
      label: 'Custom Invoice',
      href: '/create-invoice?custom=true',
      color: 'bg-green-500 hover:bg-green-600',
    },
    {
      icon: Users,
      label: 'Clients',
      href: '/clients',
      color: 'bg-purple-500 hover:bg-purple-600',
    },
    {
      icon: Package,
      label: 'Products',
      href: '/products',
      color: 'bg-orange-500 hover:bg-orange-600',
    },
  ];

  const getStatusBadge = (status: string) => {
    const variants = {
      paid: 'bg-green-100 text-green-700',
      pending: 'bg-yellow-100 text-yellow-700',
      overdue: 'bg-red-100 text-red-700',
    };
    return variants[status as keyof typeof variants] || 'bg-gray-100 text-gray-700';
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 pb-20 md:pb-8">
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white">
          <div className="max-w-7xl mx-auto px-4 py-6">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-2xl font-bold">Welcome back!</h1>
                <p className="text-blue-100 mt-1">
                  {profile?.full_name || user?.email}
                </p>
              </div>
              <button
                onClick={signOut}
                className="p-2 hover:bg-blue-500 rounded-lg transition-colors"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 -mt-8">
          <Card className="shadow-xl mb-6">
            <CardHeader>
              <CardTitle className="text-lg">Overview</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center">
                    <FileText className="w-8 h-8 mx-auto mb-2 text-blue-600" />
                    <div className="text-2xl font-bold">{stats.total}</div>
                    <div className="text-sm text-gray-600">Total</div>
                  </div>
                  <div className="text-center">
                    <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-600" />
                    <div className="text-2xl font-bold">{stats.paid}</div>
                    <div className="text-sm text-gray-600">Paid</div>
                  </div>
                  <div className="text-center">
                    <Clock className="w-8 h-8 mx-auto mb-2 text-yellow-600" />
                    <div className="text-2xl font-bold">{stats.pending}</div>
                    <div className="text-sm text-gray-600">Pending</div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="mb-6">
            <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-3">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <Link key={action.href} href={action.href}>
                    <Button
                      className={`${action.color} text-white w-full h-24 flex flex-col items-center justify-center gap-2 shadow-md`}
                    >
                      <Icon className="w-6 h-6" />
                      <span className="text-sm font-medium">{action.label}</span>
                    </Button>
                  </Link>
                );
              })}
            </div>
          </div>

          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="text-lg">Recent Transactions</CardTitle>
                <Link href="/invoices">
                  <Button variant="ghost" size="sm">
                    View All
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : recentInvoices.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <FileText className="w-12 h-12 mx-auto mb-3 text-gray-400" />
                  <p>No invoices yet</p>
                  <Link href="/create-invoice">
                    <Button className="mt-4">Create Your First Invoice</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentInvoices.map((invoice) => (
                    <Link key={invoice.id} href={`/invoices/${invoice.id}`}>
                      <div className="p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <div className="font-medium">
                              {invoice.clients?.name || 'Unknown Client'}
                            </div>
                            <div className="text-sm text-gray-500">
                              {invoice.invoice_number}
                            </div>
                          </div>
                          <Badge className={getStatusBadge(invoice.status)}>
                            {invoice.status}
                          </Badge>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-lg font-semibold">
                            ${invoice.total.toFixed(2)}
                          </span>
                          <span className="text-sm text-gray-500">
                            {new Date(invoice.issue_date).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <BottomNav />
      </div>
    </ProtectedRoute>
  );
}
