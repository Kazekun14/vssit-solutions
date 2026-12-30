"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ClientAuthContext } from "@/lib/auth-client";
import type { StoreProduct } from "@/lib/store-types";
import { AdminModerationModal } from "../products/_components/admin-moderation-modal";
import { UploadProductModal } from "../products/_components/upload-product-modal";

export function Logout() {
  return <button onClick={async () => {
    await fetch("/api/auth/sign-out", {method:"POST"});
    window.location.replace("/admin/login");
  }}>Sign out</button>;
}

export function Catalog({ctx, products, task}: {task?:string; ctx:ClientAuthContext; products:StoreProduct[]}) {
  const [mode,setMode] = useState<"new"|"review"|StoreProduct|null>(task==="add"?"new":task==="review"?"review":null);
  const router = useRouter();
  function close() {
    setMode(null);
    if (task) router.replace("/admin?view=catalog");
  }
  return <>
    <div data-actions="">
      <button onClick={()=>setMode("new")}>Add software</button>
      <button onClick={()=>setMode("review")}>Review publishers, submissions &amp; audit log</button>
    </div>
    {products.filter(product=>product.isOfficial).map(product=>
      <div key={product.id} data-row="">
        <div><strong>{product.name}</strong><p>{product.category} · {product.status}</p></div>
        <button onClick={()=>setMode(product)}>Edit listing</button>
      </div>)}
    {mode === "review" ? <AdminModerationModal onClose={close} onCreateOfficial={()=>setMode("new")} onCatalogUpdated={()=>router.refresh()} />
      : mode && <UploadProductModal authContext={ctx} editingProduct={mode==="new"?null:mode}
        onClose={close} onSaved={()=>{close();router.refresh();}} />}
  </>;
}
