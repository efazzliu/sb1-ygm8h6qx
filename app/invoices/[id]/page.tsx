'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { supabase, Invoice, InvoiceItem } from '@/lib/supabase';
import { ProtectedRoute } from '@/components/protected-route';
import { BottomNav } from '@/components/bottom-nav';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ChevronLeft, Download, Share2, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';

export default function InvoiceDetailPage() {
  const { user } = useAuth();
  const router = useRouter();
  const params = useParams();
  const invoiceId = params.id as string;

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && invoiceId) {
      fetchInvoiceDetails();
    }
  }, [user, invoiceId]);

  const fetchInvoiceDetails = async () => {
    try {
      const { data: invoiceData, error: invoiceError } = await supabase
        .from('invoices')
        .select('*, clients(*)')
        .eq('id', invoiceId)
        .eq('user_id', user?.id)
        .maybeSingle();

      if (invoiceError) throw invoiceError;

      if (!invoiceData) {
        router.push('/invoices');
        return;
      }

      setInvoice(invoiceData);

      const { data: itemsData, error: itemsError } = await supabase
        .from('invoice_items')
        .select('*')
        .eq('invoice_id', invoiceId);

      if (itemsError) throw itemsError;
      setItems(itemsData || []);
    } catch (error) {
      console.error('Error fetching invoice:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this invoice?')) return;

    try {
      const { error } = await supabase.from('invoices').delete().eq('id', invoiceId);

      if (error) throw error;
      router.push('/invoices');
    } catch (error) {
      console.error('Error deleting invoice:', error);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      paid: 'bg-green-100 text-green-700',
      pending: 'bg-yellow-100 text-yellow-700',
      overdue: 'bg-red-100 text-red-700',
    };
    return variants[status as keyof typeof variants] || 'bg-gray-100 text-gray-700';
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen flex items-center justify-center pb-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </ProtectedRoute>
    );
  }

  if (!invoice) {
    return <ProtectedRoute><div>Invoice not found</div></ProtectedRoute>;
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 pb-20 md:pb-8">
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white">
          <div className="max-w-7xl mx-auto px-4 py-6 flex items-center gap-4">
            <button onClick={() => router.back()} className="hover:bg-blue-500 p-2 rounded">
              <ChevronLeft className="w-6 h-6" />
            </button>
            <h1 className="text-2xl font-bold">Invoice {invoice.invoice_number}</h1>
          </div>
        </div>

        <div className="max-w-3xl mx-auto px-4 py-6">
          <Card className="shadow-xl mb-6">
            <CardHeader className="flex justify-between items-start md:flex-row">
              <div>
                <CardTitle className="text-2xl">{invoice.clients?.name}</CardTitle>
                <p className="text-sm text-gray-500 mt-2">{invoice.clients?.email}</p>
              </div>
              <Badge className={getStatusBadge(invoice.status)}>
                {invoice.status}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Invoice Number</p>
                  <p className="font-semibold">{invoice.invoice_number}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Issue Date</p>
                  <p className="font-semibold">
                    {new Date(invoice.issue_date).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Due Date</p>
                  <p className="font-semibold">
                    {new Date(invoice.due_date).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Total Amount</p>
                  <p className="font-semibold text-lg">${invoice.total.toFixed(2)}</p>
                </div>
              </div>

              {invoice.clients?.address && (
                <div>
                  <p className="text-sm text-gray-500 mb-2">Client Address</p>
                  <p className="font-medium">{invoice.clients.address}</p>
                </div>
              )}

              <div className="border-t pt-6">
                <h3 className="font-semibold mb-4">Items</h3>
                <div className="space-y-3">
                  {items.map((item) => (
                    <div key={item.id} className="flex justify-between p-3 bg-gray-50 rounded">
                      <div>
                        <p className="font-medium">{item.product_name}</p>
                        {item.description && (
                          <p className="text-sm text-gray-500">{item.description}</p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">${item.amount.toFixed(2)}</p>
                        <p className="text-sm text-gray-500">
                          {item.quantity} x ${item.unit_price.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t pt-6 space-y-2">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>${invoice.subtotal.toFixed(2)}</span>
                </div>
                {invoice.tax_rate > 0 && (
                  <>
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>Tax ({invoice.tax_rate}%)</span>
                      <span>${invoice.tax_amount.toFixed(2)}</span>
                    </div>
                  </>
                )}
                <div className="flex justify-between text-lg font-bold pt-2 border-t">
                  <span>Total</span>
                  <span className="text-blue-600">${invoice.total.toFixed(2)}</span>
                </div>
              </div>

              {invoice.notes && (
                <div className="bg-blue-50 p-4 rounded border border-blue-200">
                  <p className="text-sm text-gray-600">{invoice.notes}</p>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <Button className="flex-1 bg-blue-600 hover:bg-blue-700">
                  <Download className="w-4 h-4 mr-2" />
                  Download PDF
                </Button>
                <Button variant="outline" className="flex-1">
                  <Share2 className="w-4 h-4 mr-2" />
                  Share
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleDelete}
                  className="p-2"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <BottomNav />
      </div>
    </ProtectedRoute>
  );
}
