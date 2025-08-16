import  DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import './Calender.css'

interface CalendarProps {
    selectedDate: Date | null;
    onDateChange: (date: Date | null) => void;
}

function Calender({ selectedDate, onDateChange }: CalendarProps) {
    const minDate = new Date("2012-01-01")
    return <div className='calender'>
        <DatePicker
        selected = {selectedDate}
        onChange = {onDateChange}
        dateFormat={"dd/MM/yyyy"}
        minDate= {minDate}
        maxDate={new Date()}
        placeholderText='DD/MM/YYYY'
        showMonthDropdown
        showYearDropdown
        scrollableYearDropdown
        />
    </div>
  }
  
  export default Calender