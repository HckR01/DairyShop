"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { LayoutDashboard, ShoppingBag, PackagePlus, FileText, CheckCircle, Package, User, CalendarDays, Trash2, Tag } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { Product } from "@/contexts/cart-context"
import { getApiUrl } from "@/lib/api-config"

interface Order {
  _id: string
  user: { name: string; email: string }
  status: string
  totalPrice: number
  isPaid: boolean
  paymentMethod: string
  createdAt: string
  orderItems: Array<{ name: string; quantity: number; price: number }>
  shippingAddress: { street: string; city: string; pincode: string; phone: string }
}

interface DashboardStats {
  totalOrders: number
  totalSubs: number
  totalUsers: number
  totalRevenue: string
}

interface Subscription {
  _id: string
  user: { name: string; email: string }
  product: { name: string; price: number }
  quantity: number
  frequency: string
  startDate: string
  status: string
  shippingAddress: { street: string; city: string; pincode: string; phone: string }
}

interface AdminOffer {
  _id: string
  title: string
  description: string
  code: string
  discountType: "percentage" | "fixed"
  discountValue: number
  minOrderAmount: number
  startsAt: string
  endsAt: string | null
  isActive: boolean
}

export default function AdminDashboardPage() {
  const { user, isAuthenticated } = useAuth()
  const router = useRouter()
  const [activeTab, setActiveTab] = useState("overview")
  const [loading, setLoading] = useState(true)

  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [orders, setOrders] = useState<Order[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [offers, setOffers] = useState<AdminOffer[]>([])

  // Form State
  const [newProduct, setNewProduct] = useState({
    name: "",
    description: "",
    price: "",
    category: "Milk",
    unit: "Litre",
    stock: "",
    imageUrl: "https://via.placeholder.com/150",
    isSubscriptionAvailable: false
  })
  const [newOffer, setNewOffer] = useState({
    title: "",
    description: "",
    code: "",
    discountType: "percentage" as "percentage" | "fixed",
    discountValue: "",
    minOrderAmount: "0",
    schedule: "always" as "always" | "range",
    startsAt: "",
    endsAt: "",
  })

  useEffect(() => {
    // If not authenticated or not an admin, redirect
    if (!loading && (!isAuthenticated || user?.role !== "admin")) {
      router.push("/")
      toast.error("Not authorized to access Admin Dashboard")
    }
  }, [isAuthenticated, user, loading, router])

  const fetchStats = async () => {
    try {
      const res = await fetch(`${getApiUrl()}/admin/stats`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      })
      if (res.ok) setStats(await res.json())
    } catch (err) {
      console.warn("Failed to fetch admin stats")
    }
  }

  const fetchOrders = async () => {
    try {
      const res = await fetch(`${getApiUrl()}/admin/orders`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      })
      if (res.ok) setOrders(await res.json())
    } catch (err) {
      console.warn("Failed to fetch admin orders")
    }
  }

  const fetchProducts = async () => {
    try {
      const res = await fetch(`${getApiUrl()}/products`)
      if (res.ok) {
        const data = await res.json()
        setProducts(data.map((p: any) => ({ ...p, id: p._id, image: p.imageUrl })))
      }
    } catch (err) {
      console.warn("Failed to fetch admin products")
    }
  }

  const fetchSubscriptions = async () => {
    try {
      const res = await fetch(`${getApiUrl()}/admin/subscriptions`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      })
      if (res.ok) setSubscriptions(await res.json())
    } catch (err) {
      console.warn("Failed to fetch admin subscriptions")
    }
  }

  const fetchOffers = async () => {
    try {
      const res = await fetch(`${getApiUrl()}/admin/offers`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        cache: "no-store",
      })
      if (res.ok) setOffers(await res.json())
    } catch (err) {
      console.warn("Failed to fetch admin offers")
    }
  }

  useEffect(() => {
    if (isAuthenticated && user?.role === "admin") {
      setLoading(true)
      Promise.all([fetchStats(), fetchOrders(), fetchProducts(), fetchSubscriptions(), fetchOffers()]).finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [isAuthenticated, user])

  useEffect(() => {
    if (!isAuthenticated || user?.role !== "admin") return

    const refreshIfVisible = () => {
      if (document.visibilityState !== "visible") return
      fetchStats()
      fetchOrders()
      fetchProducts()
      fetchSubscriptions()
      fetchOffers()
    }
    const interval = window.setInterval(refreshIfVisible, 20000)
    document.addEventListener("visibilitychange", refreshIfVisible)

    return () => {
      window.clearInterval(interval)
      document.removeEventListener("visibilitychange", refreshIfVisible)
    }
  }, [isAuthenticated, user?.role])

  const handleUpdateOrderStatus = async (orderId: string, status: string) => {
    try {
      const res = await fetch(`${getApiUrl()}/admin/order/${orderId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify({ status })
      })
      if (res.ok) {
        toast.success("Order status updated")
        fetchOrders()
      } else {
        toast.error("Failed to update status")
      }
    } catch (err) {
      toast.error("Network error")
    }
  }

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch(`${getApiUrl()}/products`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify({
          ...newProduct,
          price: Number(newProduct.price),
          stock: Number(newProduct.stock)
        })
      })
      if (res.ok) {
        toast.success("Product added successfully!")
        fetchProducts()
        setNewProduct({
          name: "", description: "", price: "", category: "Milk", unit: "Litre", stock: "", imageUrl: "https://via.placeholder.com/150", isSubscriptionAvailable: false
        })
        setActiveTab("inventory")
      } else {
        const error = await res.json()
        toast.error(error.message || "Failed to add product")
      }
    } catch (err) {
      toast.error("Network error")
    }
  }

  const handleDeleteProduct = async (productId: string) => {
    if (!window.confirm("Are you sure you want to delete this product?")) return

    try {
      const res = await fetch(`${getApiUrl()}/products/${productId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`
        }
      })
      if (res.ok) {
        toast.success("Product deleted successfully!")
        fetchProducts()
      } else {
        toast.error("Failed to delete product")
      }
    } catch (err) {
      toast.error("Network error")
    }
  }

  const handleCreateOffer = async (event: React.FormEvent) => {
    event.preventDefault()
    if (newOffer.schedule === "range" && (!newOffer.startsAt || !newOffer.endsAt)) {
      toast.error("Choose both a start and end time for a scheduled offer")
      return
    }

    try {
      const res = await fetch(`${getApiUrl()}/admin/offers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          title: newOffer.title,
          description: newOffer.description,
          code: newOffer.code,
          discountType: newOffer.discountType,
          discountValue: Number(newOffer.discountValue),
          minOrderAmount: Number(newOffer.minOrderAmount || 0),
          startsAt: newOffer.schedule === "range" ? new Date(newOffer.startsAt).toISOString() : new Date().toISOString(),
          endsAt: newOffer.schedule === "range" ? new Date(newOffer.endsAt).toISOString() : null,
        }),
      })

      if (!res.ok) {
        const error = await res.json()
        toast.error(error.message || "Could not create offer")
        return
      }

      toast.success("Offer created")
      setNewOffer({
        title: "",
        description: "",
        code: "",
        discountType: "percentage",
        discountValue: "",
        minOrderAmount: "0",
        schedule: "always",
        startsAt: "",
        endsAt: "",
      })
      fetchOffers()
    } catch (error) {
      toast.error("Network error while creating offer")
    }
  }

  const handleToggleOffer = async (offer: AdminOffer) => {
    try {
      const res = await fetch(`${getApiUrl()}/admin/offers/${offer._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ isActive: !offer.isActive }),
      })
      if (res.ok) {
        toast.success(offer.isActive ? "Offer closed" : "Offer reopened")
        fetchOffers()
      } else {
        const error = await res.json()
        toast.error(error.message || "Could not update offer")
      }
    } catch (error) {
      toast.error("Network error while updating offer")
    }
  }

  const offerState = (offer: AdminOffer) => {
    const now = new Date()
    if (!offer.isActive) return "Closed"
    if (new Date(offer.startsAt) > now) return "Scheduled"
    if (offer.endsAt && new Date(offer.endsAt) < now) return "Expired"
    return "Live"
  }

  if (loading) return <div className="flex h-[50vh] items-center justify-center">Loading dashboard...</div>
  if (!isAuthenticated || user?.role !== "admin") return null

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground">Manage your dairy shop, orders, and inventory.</p>
        </div>
        <Badge variant="outline" className="text-sm">
          Logged in as {user.name} (Admin)
        </Badge>
      </div>

      <div className="flex flex-col gap-8 md:flex-row">
        {/* Sidebar */}
        <div className="w-full md:w-64 shrink-0">
          <nav className="flex flex-row space-x-2 md:flex-col md:space-x-0 md:space-y-2 overflow-x-auto pb-4 md:pb-0">
            <Button
              variant={activeTab === "overview" ? "default" : "ghost"}
              className="justify-start whitespace-nowrap"
              onClick={() => setActiveTab("overview")}
            >
              <LayoutDashboard className="mr-2 h-4 w-4" />
              Overview
            </Button>
            <Button
              variant={activeTab === "orders" ? "default" : "ghost"}
              className="justify-start whitespace-nowrap"
              onClick={() => setActiveTab("orders")}
            >
              <FileText className="mr-2 h-4 w-4" />
              Orders
            </Button>
            <Button
              variant={activeTab === "subscriptions" ? "default" : "ghost"}
              className="justify-start whitespace-nowrap"
              onClick={() => setActiveTab("subscriptions")}
            >
              <CalendarDays className="mr-2 h-4 w-4" />
              Subscriptions
            </Button>
            <Button
              variant={activeTab === "inventory" ? "default" : "ghost"}
              className="justify-start whitespace-nowrap"
              onClick={() => setActiveTab("inventory")}
            >
              <Package className="mr-2 h-4 w-4" />
              Inventory
            </Button>
            <Button
              variant={activeTab === "add-item" ? "default" : "ghost"}
              className="justify-start whitespace-nowrap"
              onClick={() => setActiveTab("add-item")}
            >
              <PackagePlus className="mr-2 h-4 w-4" />
              Add New Item
            </Button>
            <Button
              variant={activeTab === "offers" ? "default" : "ghost"}
              className="justify-start whitespace-nowrap"
              onClick={() => setActiveTab("offers")}
            >
              <Tag className="mr-2 h-4 w-4" />
              Offers
            </Button>
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1">
          
          {/* OVERVIEW TAB */}
          {activeTab === "overview" && stats && (
            <div className="space-y-6">
              <h2 className="text-2xl font-semibold">Overview Statistics</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
                    <ShoppingBag className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stats.totalOrders}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                    <span className="text-muted-foreground">₹</span>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stats.totalRevenue}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Active Subs</CardTitle>
                    <CheckCircle className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stats.totalSubs}</div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                    <User className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stats.totalUsers}</div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* ORDERS TAB */}
          {activeTab === "orders" && (
            <div className="space-y-6">
              <h2 className="text-2xl font-semibold">Manage Orders</h2>
              <div className="space-y-4">
                {orders.length === 0 ? (
                  <p className="text-muted-foreground">No orders found.</p>
                ) : (
                  orders.map(order => (
                    <Card key={order._id}>
                      <CardContent className="p-6">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="font-semibold text-lg">Order #{order._id.slice(-6)}</p>
                            <p className="text-sm text-muted-foreground">By: {order.user?.name || "Guest"} ({order.user?.email || "N/A"})</p>
                            <p className="text-sm text-muted-foreground">Date: {new Date(order.createdAt).toLocaleDateString()}</p>
                            <div className="mt-2 text-sm">
                              {order.orderItems?.map((item, i) => (
                                <span key={i} className="inline-block mr-2 bg-secondary px-2 py-1 rounded">
                                  {item.quantity}x {item.name}
                                </span>
                              ))}
                            </div>
                            <p className="mt-2 font-bold text-primary">Total: ₹{order.totalPrice}</p>
                          </div>
                          <div className="flex flex-col gap-2 min-w-[150px]">
                            <Select 
                              defaultValue={order.status} 
                              onValueChange={(val) => handleUpdateOrderStatus(order._id, val)}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Status" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Pending">Pending</SelectItem>
                                <SelectItem value="Confirmed">Confirmed</SelectItem>
                                <SelectItem value="Out for Delivery">Out for Delivery</SelectItem>
                                <SelectItem value="Delivered">Delivered</SelectItem>
                                <SelectItem value="Cancelled">Cancelled</SelectItem>
                              </SelectContent>
                            </Select>
                            <Badge variant={order.isPaid ? "default" : "destructive"} className="justify-center">
                              {order.isPaid ? "Paid" : "Unpaid"} - {order.paymentMethod}
                            </Badge>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </div>
          )}

          {/* SUBSCRIPTIONS TAB */}
          {activeTab === "subscriptions" && (
            <div className="space-y-6">
              <h2 className="text-2xl font-semibold">Manage Subscriptions</h2>
              <div className="space-y-4">
                {subscriptions.length === 0 ? (
                  <p className="text-muted-foreground">No active subscriptions found.</p>
                ) : (
                  subscriptions.map(sub => (
                    <Card key={sub._id}>
                      <CardContent className="p-6">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="font-semibold text-lg">Sub #{sub._id.slice(-6)}</p>
                            <p className="text-sm text-muted-foreground">By: {sub.user?.name || "Guest"} ({sub.user?.email || "N/A"})</p>
                            <p className="text-sm text-muted-foreground">Started: {new Date(sub.startDate).toLocaleDateString()}</p>
                            <div className="mt-2 text-sm">
                              <span className="inline-block mr-2 bg-secondary px-2 py-1 rounded">
                                {sub.quantity}x {sub.product?.name || "Unknown Product"}
                              </span>
                              <Badge variant="outline">{sub.frequency}</Badge>
                            </div>
                            <p className="mt-2 text-sm text-muted-foreground">Delivery: {sub.shippingAddress.street}, {sub.shippingAddress.city}</p>
                          </div>
                          <div className="flex flex-col gap-2 min-w-[150px]">
                            <Badge variant={sub.status === "Active" ? "default" : "secondary"} className="justify-center py-1">
                              Status: {sub.status}
                            </Badge>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </div>
          )}

          {/* INVENTORY TAB */}
          {activeTab === "inventory" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-semibold">Inventory</h2>
                <Button onClick={() => setActiveTab("add-item")}>Add New Item</Button>
              </div>
              <div className="rounded-md border">
                <table className="min-w-full divide-y">
                  <thead className="bg-muted">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-medium">Product</th>
                      <th className="px-4 py-3 text-left text-sm font-medium">Category</th>
                      <th className="px-4 py-3 text-left text-sm font-medium">Price</th>
                      <th className="px-4 py-3 text-left text-sm font-medium">Stock</th>
                      <th className="px-4 py-3 text-left text-sm font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {products.map(product => (
                      <tr key={product.id}>
                        <td className="px-4 py-3 text-sm font-medium">{product.name}</td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">{product.category}</td>
                        <td className="px-4 py-3 text-sm">₹{product.price}</td>
                        <td className="px-4 py-3 text-sm">
                          <Badge variant={product.stock && product.stock > 10 ? "secondary" : "destructive"}>
                            {product.stock || 0} in stock
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <Button 
                            variant="destructive" 
                            size="icon" 
                            className="h-8 w-8"
                            onClick={() => handleDeleteProduct(product.id)}
                            title="Delete Product"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ADD ITEM TAB */}
          {activeTab === "add-item" && (
            <div className="space-y-6 max-w-xl">
              <h2 className="text-2xl font-semibold">Add New Product</h2>
              <form onSubmit={handleAddProduct} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Product Name</Label>
                    <Input id="name" required value={newProduct.name} onChange={e => setNewProduct({...newProduct, name: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="price">Price (₹)</Label>
                    <Input id="price" type="number" required value={newProduct.price} onChange={e => setNewProduct({...newProduct, price: e.target.value})} />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="category">Category</Label>
                    <Input id="category" required value={newProduct.category} onChange={e => setNewProduct({...newProduct, category: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="unit">Unit (e.g. 1 Liter)</Label>
                    <Input id="unit" required value={newProduct.unit} onChange={e => setNewProduct({...newProduct, unit: e.target.value})} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="stock">Initial Stock</Label>
                    <Input id="stock" type="number" required value={newProduct.stock} onChange={e => setNewProduct({...newProduct, stock: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="imageUrl">Image URL</Label>
                    <Input id="imageUrl" value={newProduct.imageUrl} onChange={e => setNewProduct({...newProduct, imageUrl: e.target.value})} />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Input id="description" required value={newProduct.description} onChange={e => setNewProduct({...newProduct, description: e.target.value})} />
                </div>

                <Button type="submit" className="w-full">Create Product</Button>
              </form>
            </div>
          )}

          {/* OFFERS TAB */}
          {activeTab === "offers" && (
            <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
              <Card>
                <CardHeader>
                  <CardTitle>Create an offer</CardTitle>
                  <CardDescription>
                    Choose always available or set a precise date and time range.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCreateOffer} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="offer-title">Offer title</Label>
                      <Input
                        id="offer-title"
                        required
                        value={newOffer.title}
                        onChange={(event) => setNewOffer({ ...newOffer, title: event.target.value })}
                        placeholder="Weekend dairy savings"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="offer-description">Description</Label>
                      <Input
                        id="offer-description"
                        required
                        value={newOffer.description}
                        onChange={(event) => setNewOffer({ ...newOffer, description: event.target.value })}
                        placeholder="Save on fresh milk and paneer this weekend"
                      />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="offer-code">Coupon code</Label>
                        <Input
                          id="offer-code"
                          required
                          value={newOffer.code}
                          onChange={(event) => setNewOffer({ ...newOffer, code: event.target.value.toUpperCase() })}
                          placeholder="WEEKEND20"
                          className="font-mono uppercase"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Discount type</Label>
                        <Select
                          value={newOffer.discountType}
                          onValueChange={(value: "percentage" | "fixed") => setNewOffer({ ...newOffer, discountType: value })}
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="percentage">Percentage off</SelectItem>
                            <SelectItem value="fixed">Fixed Rs. off</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="offer-discount">
                          {newOffer.discountType === "percentage" ? "Discount (%)" : "Discount (Rs.)"}
                        </Label>
                        <Input
                          id="offer-discount"
                          type="number"
                          min="1"
                          required
                          value={newOffer.discountValue}
                          onChange={(event) => setNewOffer({ ...newOffer, discountValue: event.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="offer-minimum">Minimum order (Rs.)</Label>
                        <Input
                          id="offer-minimum"
                          type="number"
                          min="0"
                          value={newOffer.minOrderAmount}
                          onChange={(event) => setNewOffer({ ...newOffer, minOrderAmount: event.target.value })}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Availability</Label>
                      <Select
                        value={newOffer.schedule}
                        onValueChange={(value: "always" | "range") => setNewOffer({ ...newOffer, schedule: value })}
                      >
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="always">Always available</SelectItem>
                          <SelectItem value="range">Set a date and time range</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {newOffer.schedule === "range" && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="offer-start">Starts</Label>
                          <Input
                            id="offer-start"
                            type="datetime-local"
                            required
                            value={newOffer.startsAt}
                            onChange={(event) => setNewOffer({ ...newOffer, startsAt: event.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="offer-end">Ends</Label>
                          <Input
                            id="offer-end"
                            type="datetime-local"
                            required
                            value={newOffer.endsAt}
                            onChange={(event) => setNewOffer({ ...newOffer, endsAt: event.target.value })}
                          />
                        </div>
                      </div>
                    )}
                    <Button type="submit" className="w-full">Create offer</Button>
                  </form>
                </CardContent>
              </Card>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-semibold">Offer controls</h2>
                    <p className="text-sm text-muted-foreground">Close or reopen an offer at any time.</p>
                  </div>
                  <Badge variant="outline">{offers.length} total</Badge>
                </div>
                {offers.length === 0 ? (
                  <Card><CardContent className="py-10 text-center text-muted-foreground">No offers created yet.</CardContent></Card>
                ) : offers.map((offer) => {
                  const state = offerState(offer)
                  return (
                    <Card key={offer._id}>
                      <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-semibold">{offer.title}</p>
                            <Badge variant={state === "Live" ? "default" : state === "Closed" ? "destructive" : "secondary"}>{state}</Badge>
                          </div>
                          <p className="mt-1 text-sm text-muted-foreground">{offer.description}</p>
                          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            <span className="font-mono font-semibold text-primary">{offer.code}</span>
                            <span>{offer.discountType === "percentage" ? `${offer.discountValue}% off` : `Rs.${offer.discountValue} off`}</span>
                            <span>{offer.minOrderAmount > 0 ? `Min. Rs.${offer.minOrderAmount}` : "No minimum"}</span>
                            <span>
                              {offer.endsAt
                                ? `${new Date(offer.startsAt).toLocaleString()} to ${new Date(offer.endsAt).toLocaleString()}`
                                : "Always available"}
                            </span>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant={offer.isActive ? "destructive" : "outline"}
                          onClick={() => handleToggleOffer(offer)}
                        >
                          {offer.isActive ? "Close offer" : "Reopen offer"}
                        </Button>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
