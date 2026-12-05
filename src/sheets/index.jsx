import QuickAdd from './QuickAdd.jsx';
import Settings from './Settings.jsx';
import MetricsSheet from './Metrics.jsx';
import DaySheet from './Day.jsx';
import TaskOne from './TaskOne.jsx';
import AvoidSheet from '../components/Avoid.jsx';
import WeightPage from './WeightPage.jsx';
import { FoodEdit, FoodViewSheet, WorkoutEdit } from './Library.jsx';
import { PlanActSheet, PlanDaySheet } from '../components/Plan.jsx';
import BooksSheet from './Books.jsx';
import ProteinSheet from './ProteinPicker.jsx';
import Insights from './Insights.jsx';
import CatchUp from './CatchUp.jsx';
import TodosTab from '../screens/Todos.jsx';
import { CheckupSheet } from '../screens/Checkups.jsx';
import { ExerciseSheet } from '../screens/Workout.jsx';
import HabitImage from './HabitImage.jsx';
import Supps from './Supps.jsx';
import { TodoAddSheet } from '../screens/Todos.jsx';
import { SharingSheet, TeamJoin, TeamNew } from '../screens/Together.jsx';
import { ChallengePick, ChallengeSheet } from '../components/Gamify.jsx';
import { Blood, CloseDay, ListForm, LogFood, LogWorkout, Measure, NewFood, NewWorkout, Routine, Sleep, TaskForm, Water, Weight } from './Forms.jsx';

export const SHEETS = {
  quick: QuickAdd, settings: Settings, metrics: MetricsSheet, day: DaySheet, taskOne: TaskOne, avoid: AvoidSheet, weightPage: WeightPage, foodEdit: FoodEdit, workoutEdit: WorkoutEdit, foodView: FoodViewSheet, planDay: PlanDaySheet, planAct: PlanActSheet, books: BooksSheet, logFood: ProteinSheet, logFoodAll: LogFood, newFood: FoodEdit, logWorkout: LogWorkout, newWorkout: WorkoutEdit,
  water: Water, weight: Weight, sleep: Sleep, routine: Routine, closeDay: CloseDay, task: TaskForm, list: ListForm,
  measure: Measure, blood: Blood, todoAdd: TodoAddSheet, insights: Insights, catchUp: CatchUp, todos: TodosSheet, checkup: CheckupSheet, exercise: ExerciseSheet, habitImage: HabitImage, supps: Supps, teamNew: TeamNew, teamJoin: TeamJoin, sharing: SharingSheet, challenge: ChallengeSheet, challengePick: ChallengePick,
};

function TodosSheet() { return <><h2>To-do</h2><TodosTab /></>; }
