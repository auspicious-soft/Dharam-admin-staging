import { Toaster } from "@/components/ui/sonner";
import AppRoutes from "./routes/AppRoutes";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { useEffect } from "react";

const router = createBrowserRouter([

  {

    path: "*",

    element: <AppShell />,

  },

]);



function AppShell() {

  return (

    <>

      <Toaster position="top-right" richColors />

      <AppRoutes />

    </>

  );

}



function App() {
  useEffect(() => {
    const disableRightClick = (event: MouseEvent) => {
      event.preventDefault();
    };

    document.addEventListener("contextmenu", disableRightClick);

    return () => {
      document.removeEventListener("contextmenu", disableRightClick);
    };
  }, []);

  return <RouterProvider router={router} />;

}



export default App;
