import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default async function ShopThanksPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const { order } = await searchParams;

  return (
    <Card>
      <CardContent className="space-y-4 py-10">
        <h1 className="text-2xl font-semibold text-slate-900">
          Preview order saved
        </h1>
        <p className="text-slate-600">
          This is an admin shop preview
          {order ? (
            <>
              {" "}
              (
              <span className="font-medium text-slate-900">
                #{order.slice(0, 8)}
              </span>
              )
            </>
          ) : null}
          . It is marked as preview and will not inflate dashboard revenue.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href="/orders">View orders</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/shop">Back to shop preview</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
