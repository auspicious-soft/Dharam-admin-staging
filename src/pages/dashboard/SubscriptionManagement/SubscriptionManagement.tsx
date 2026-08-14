import CourseSelect from "@/components/reusableComponents/CourseSelect";
import SubscriptionList from "@/components/subscriptions/SubscriptionList";
import { useState } from "react";


const SubscriptionManagement = () => {
  const [selectedCourse, setSelectedCourse] = useState("");
  const [selectedMonths, setSelectedMonths] = useState<1 | 3>(3);

  return (
   <div className="flex flex-col gap-5 ">
       <div className="flex justify-between flex-col lg:flex-row gap-4 items-center">
        <h2 className="justify-start text-2xl font-bold w-full lg:w-auto">
         Subscription Management
        </h2>  

        <div className="flex flex-wrap flex-1 w-full gap-2 lg:gap-4 lg:justify-end">
          <div className="inline-flex items-center rounded-lg border border-[#D9E2EC] p-1 bg-white">
            <button
              type="button"
              onClick={() => setSelectedMonths(1)}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                selectedMonths === 1
                  ? "bg-[#EAF6FF] text-[#0B6FB8] font-semibold"
                  : "text-[#486581]"
              }`}
            >
              1 Month
            </button>
            <button
              type="button"
              onClick={() => setSelectedMonths(3)}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
                selectedMonths === 3
                  ? "bg-[#EAF6FF] text-[#0B6FB8] font-semibold"
                  : "text-[#486581]"
              }`}
            >
              3 Month
            </button>
          </div>
          <CourseSelect value={selectedCourse} onChange={setSelectedCourse} />
          
        </div>
      </div>
      
      <SubscriptionList months={selectedMonths} courseId={selectedCourse} />
    </div>
  );
};

export default SubscriptionManagement;
