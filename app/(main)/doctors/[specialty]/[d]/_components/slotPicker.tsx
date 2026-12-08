"use client"

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { format } from 'date-fns';
import { ChevronRight, Clock } from 'lucide-react';
import React, { useState } from 'react'
import type { DaySlot, DaySlots } from "@/lib/types";

type SlotPickerProps = {
  days: DaySlots[];
  onSelectSlot: (slot: DaySlot) => void;
};

const toDate = (value: string | Date): Date =>
  value instanceof Date ? value : new Date(value);

const SlotPicker = ({days, onSelectSlot}: SlotPickerProps) => {

    const [selectedSlot, setSelectedSlot] = useState<DaySlot | null>(null);

    const firstDayWithSlots = days.find((day)=> day.slots.length > 0)?.date || days[0]?.date;

    const [activeTab, setActiveTab] = useState(firstDayWithSlots);

    const handleSlotSelect = (slot:DaySlot)=>{
        setSelectedSlot(slot);
    };

    const confirmSelection = ()=>{
        if(selectedSlot){
            onSelectSlot(selectedSlot)
        }
    }
  return (
    <div className='space-y-6'>
        <Tabs defaultValue={activeTab} onValueChange={setActiveTab} className='w-full'>
            <TabsList className='w-full justify-start'>
                {days.map((day)=>(

                <TabsTrigger
                    key={day.date}
                    value={day.date}
                    disabled={day.slots.length === 0}
                    className={day.slots.length === 0 ? "opacity-50 cursor-not-allowed" : ""}
                    >
                        <div className='flex gap-2'>
                            <div className='opacity-80'>
                                {format(new Date(day.date), "MMM d")}
                            </div>
                            <div>
                                {format(new Date(day.date), "EEE")}

                            </div>

                            {day.slots.length > 0 && (
                                <div className='ml-2 bg-emerald-900/30 text-emerald-400 text-xs px-2 py-1 rounded'>
                                    {day.slots.length}
                                </div>
                            )}
                        </div>
                    </TabsTrigger>
                ))}
                
            </TabsList>
           
           {days.map((day)=>(

            <TabsContent key={day.date}
                        value={day.date}
                        className='pt-4'>
                            {day.slots.length === 0 ? (
                                <div className='text-center py-8 text-muted-foreground'>No available slots for this day</div>
                            ) : (
                                <div className='space-y-3'>
                                    
                                    <h3 className='text-lg font-medium text-white mb-2'>{day.displayDate}</h3>

                                <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2'>
                                {day.slots.map((slot:DaySlot)=>(
                                    <Card key={toDate(slot.startTime).toISOString()} 
                                    className={`border-emerald-900/20 cursor-pointer transition-all
                                     ${
                                       selectedSlot &&
                                       toDate(selectedSlot.startTime).getTime() ===
                                         toDate(slot.startTime).getTime()
                                         ? "bg-emerald-900/30 border-emerald-600"
                                         : "hover:border-emerald-700/40"
                                     }`}
                                     onClick={()=>handleSlotSelect(slot)}>

                                        <CardContent className='p-3 flex items-centerr'>
                                            <Clock className={`h-4 w-4 mr-2 ${
                                              selectedSlot &&
                                              toDate(selectedSlot.startTime).getTime() ===
                                                toDate(slot.startTime).getTime()
                                                ? "text-emerald-400"
                                                : "text-muted-foreground"
                                            }`}
                                            />

                                            <span className={
                                              selectedSlot &&
                                              toDate(selectedSlot.startTime).getTime() ===
                                                toDate(slot.startTime).getTime()
                                                ? "text-white"
                                                : "text-muted-foreground"
                                            }>
                                                {format(toDate(slot.startTime), "h:mm a")}
                                            </span>
                                        </CardContent>
                                    </Card>

                                ))}
                                </div>


                                </div>
                            )}
                        </TabsContent>
           ))}
        </Tabs>

        <div className='flex justify-end'>
            <Button onClick={confirmSelection} 
            disabled={!selectedSlot} 
            className='bg-emerald-600 hover:bg-emerald-700'>
                Continue <ChevronRight className='ml-2 h-4 w-4'/>
            </Button>
        </div>
    </div>
  )
}

export default SlotPicker