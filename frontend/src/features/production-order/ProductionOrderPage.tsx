import { ProductionOrderHeader } from "./components/ProductionOrderHeader";
import { ProductionOrderKPIs } from "./components/ProductionOrderKPIs";
import { ProductionOrderFilter } from "./components/ProductionOrderFilter";
import { ProductionOrderTable } from "./components/ProductionOrderTable";
import { ProductionOrderDetailsDrawer } from "./components/ProductionOrderDetailsDrawer";
import { AddProductionOrderDialog } from "./components/AddProductionOrderDialog";
import { EditProductionOrderDialog } from "./components/EditProductionOrderDialog";

export default function ProductionOrderPage() {
  return (
    <div className="flex flex-col flex-1 min-h-[calc(100vh-3.5rem)] bg-zinc-950 relative">
      <ProductionOrderHeader />
      <ProductionOrderKPIs />
      <ProductionOrderFilter />
      <ProductionOrderTable />
      
      <ProductionOrderDetailsDrawer />
      <AddProductionOrderDialog />
      <EditProductionOrderDialog />
    </div>
  );
}
