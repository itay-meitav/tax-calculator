'use client';

import { sendGAEvent } from '@next/third-parties/google'
import styles from "./page.module.scss";
import JSConfetti from "js-confetti";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import CountUp from 'react-countup';
import { AiOutlineClose, AiOutlineQuestionCircle } from "react-icons/ai";
import { useEffect, useRef, useState } from "react";
import AnimatedContent, { SMOOTH_EASE } from "./components/AnimatedContent";
import { TAXES_2026, TAX_DATA_CHECKED, calculateReservistPoints } from './enums'
import { calculateTax, google, parseNumber, parseUpperLimit } from "./functions";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import FeedbackButton from "./components/FeedbackButton";
import Image from "next/image";
import Link from "next/link";

const initialCalculationState = {
  monthlyTax2023: 0,
  annualTax2023: 0,
  monthlyTax2025: 0,
  annualTax2025: 0,
  monthlyTax2026: 0,
  annualTax2026: 0,
  monthlyDifference: 0,
  annualDifference: 0,
  actions: [] as string[],
  reservistPoints: 0,
  reservistDays: 0,
}

export default function Home() {
  const confettiRef = useRef<JSConfetti | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const calculatorRef = useRef<HTMLDivElement>(null);
  const reservistInfoRef = useRef<HTMLDivElement>(null);

  const [income, setIncome] = useState<any>("");
  const [isSet, setIsSet] = useState<boolean>(false);
  const [points, setPoints] = useState<any>(2.25);
  const [reservistDays, setReservistDays] = useState<any>("");
  const [isReservist, setIsReservist] = useState<boolean>(false);
  const [popup, setPopup] = useState<boolean>(false);
  const [calculation, setCalculation] = useState(initialCalculationState);
  const [prevCalculation, setPrevCalculation] = useState(initialCalculationState);

  const scrollToSection = (ref: React.RefObject<HTMLDivElement | null>) => {
    if (ref.current) {
      ref.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  useEffect(() => {
    confettiRef.current = new JSConfetti();
  }, []);

  const triggerConfetti = () => {
    if (confettiRef.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      confettiRef.current.addConfetti({
        emojis: ['🎉', '🎊', '💰', '💵', '🤑'],
        emojiSize: 50,
        confettiNumber: 30,
      });
    }
  };

  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.4, ease: SMOOTH_EASE }}>
    <div className={styles.container}>
      <Navbar />
      
      <div className={styles.bgDecoration}>
        <div className={styles.bgCircle1} />
        <div className={styles.bgCircle2} />
        <div className={styles.bgCircle3} />
      </div>

      <AnimatePresence>
        {popup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={styles.modalOverlay}
            onClick={() => setPopup(false)}
          >
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 12, opacity: 0, transition: { duration: 0.2 } }}
              className={styles.modal}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className={styles.closeButton}
                onClick={() => setPopup(false)}
                aria-label="סגירה"
              >
                <AiOutlineClose size={20} />
              </button>
              <div className={styles.modalText}>
                <h3>איך ביצענו את החישוב ל-2027?</h3>
                <div className={styles.modalContent}>
                  <p>
                    הזנתם את הסכום <span className={styles.highlight}>{income ? parseNumber(income) : ''}</span> מה שמעמיד
                    אתכם במדרגה <span className={styles.highlight}>{income ? parseUpperLimit(income) : ''}</span>
                  </p>
                  <p className={styles.taxNote}>
                    💡 שימו לב: לא משלמים את שיעור המס הגבוה על כל ה־{parseNumber(income)}. כל מדרגה ממוסה בנפרד לפי השיעור שלה.
                  </p>
                  <div className={styles.actionsList}>
                    {calculation.actions.map((x, i) => (
                      <p key={i}>{x}</p>
                    ))}
                  </div>
                  <p className={styles.summary}>
                    סה״כ מס חודשי: <span className={styles.highlight}>{parseNumber(calculation.monthlyTax2026)}</span>
                    {' | '}
                    מס שנתי: <span className={styles.highlight}>{parseNumber(calculation.annualTax2026)}</span>
                  </p>
                </div>
              </div>
              <div className={styles.tableWrapper}>
                <table className={styles.gridTable}>
                  <thead>
                    <tr>
                      <th>
                        <span className={styles.headerWithTooltip}>
                          <span className={styles.tooltip}>
                            <AiOutlineQuestionCircle size={14} />
                            <span className={styles.tooltipText}>
                              הסכום המצטבר של ההכנסה החודשית עד סוף אותה מדרגה.
                              זהו לא סכום שממוסים עליו בבת אחת, אלא גבול עליון מצטבר.
                            </span>
                          </span>
                          הכנסה חודשית מצטברת
                        </span>
                      </th>
                      <th>
                        <span className={styles.headerWithTooltip}>
                          <span className={styles.tooltip}>
                            <AiOutlineQuestionCircle size={14} />
                            <span className={styles.tooltipText}>
                              טווח ההכנסה החודשית שעליו חל אותו שיעור מס.
                              <br /><br />
                              לדוגמה:<br />
                              עד 7,010 ₪ → מס 10%<br />
                              בין 7,011–10,060 ₪ → מס 14%<br />
                              וכן הלאה.
                            </span>
                          </span>
                          הכנסה חודשית למדרגה
                        </span>
                      </th>
                      <th>שיעור המס</th>
                    </tr>
                  </thead>
                  <tbody>
                    {TAXES_2026.taxBrackets.map((x, i) => (
                      <tr key={i}>
                        <td>{parseNumber(x.upperLimit)}</td>
                        <td>
                          {parseNumber(x.upperLimit - (TAXES_2026.taxBrackets[i - 1]?.upperLimit ?? 0))}
                        </td>
                        <td>{Math.floor(x.rate * 100) + '%'}</td>
                      </tr>
                    ))}
                    <tr>
                      <td>
                        מעל{" "}
                        {parseNumber(
                          TAXES_2026.taxBrackets[
                            TAXES_2026.taxBrackets.length - 1
                          ].upperLimit
                        )}
                      </td>
                      <td>כל שקל נוסף</td>
                      <td>50%</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className={styles.main} ref={calculatorRef} id="calculator">
        <motion.div 
          className={styles.heroSection}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: SMOOTH_EASE }}
        >
          <h1>מחשבון הפרשי מס</h1>
          <p className={styles.subtitle}>השוו את המס שלכם בין 2023 ל-2027 וגלו כמה תשלמו פחות</p>
          <p className={styles.smallNote}>הנתונים נבדקו לאחרונה ב-{TAX_DATA_CHECKED}</p>
        </motion.div>

        <motion.form
          className={styles.formSection}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: SMOOTH_EASE }}
          onSubmit={(e) => {
            e.preventDefault();

            setPrevCalculation(calculation);
            const reservistDaysValue = isReservist ? parseInt(reservistDays) || 0 : 0;
            const incomeValue = parseFloat(income) || 0;
            const creditsValue = parseFloat(points) || 0;
            const calculated = calculateTax(incomeValue, creditsValue, reservistDaysValue);
            setCalculation(calculated);

            if (calculation.monthlyTax2026 !== prevCalculation.monthlyTax2026) {
              // Never send the salary or reserve days: the privacy policy (/terms) promises they stay in the browser.
              google.event({ action: 'calculate', data: {} });
            }

            setIsSet(true);

            setTimeout(() => {
              if (resultsRef.current) {
                resultsRef.current.scrollIntoView({
                  behavior: 'smooth',
                  block: 'center'
                });
              }
            }, 0);

            triggerConfetti();
          }}
        >
          <div className={styles.formCard}>
            <div className={styles.inputGroup}>
              <label htmlFor="income">
                משכורת ברוטו חודשית
              </label>
              <div className={styles.inputWrapper}>
                <input
                  id="income"
                  value={income}
                  onChange={(e) => setIncome(e.currentTarget.value)}
                  placeholder="לדוגמה: 15,000"
                  required
                  type="number"
                  min={0}
                />
                <span className={styles.inputSuffix}>₪</span>
              </div>
            </div>
            <div className={styles.inputGroup}>
              <label htmlFor="points">
                נקודות זיכוי רגילות
              </label>
              <div className={styles.inputWrapper}>
                <input
                  id="points"
                  value={points}
                  onChange={(e) => setPoints(e.currentTarget.value)}
                  placeholder="2.25"
                  type="number"
                  step="0.25"
                  min={0}
                />
              </div>
              <span className={styles.smallNote}>תושב ישראל: 2.25, תושבת ישראל: 2.75</span>
            </div>
            
            <div className={styles.reservistSection}>
              <div className={styles.checkboxGroup}>
                <label className={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={isReservist}
                    onChange={(e) => setIsReservist(e.target.checked)}
                  />
                  אני משרת/ת מילואים כלוחם/ת
                </label>
                <button
                  type="button"
                  className={styles.infoButtonSmall}
                  onClick={() => scrollToSection(reservistInfoRef)}
                  aria-label="מידע על נקודות זיכוי למילואים"
                >
                  <AiOutlineQuestionCircle size={18} />
                </button>
              </div>
              
              <AnimatePresence initial={false}>
              {isReservist && (
                <motion.div
                  className={styles.inputGroup}
                  style={{ overflow: 'hidden' }}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <label htmlFor="reservistDays">
                    ימי מילואים מזכים בשנת 2026
                  </label>
                  <div className={styles.inputWrapper}>
                    <input
                      id="reservistDays"
                      value={reservistDays}
                      onChange={(e) => setReservistDays(e.currentTarget.value)}
                      placeholder="לדוגמה: 45"
                      type="number"
                      min={0}
                      max={365}
                    />
                    <span className={styles.inputSuffix}>ימים</span>
                  </div>
                  <span className={styles.inputHint}>
                    {reservistDays >= 30 
                      ? `זכאות: ${calculateReservistPoints(parseInt(reservistDays) || 0)} נקודות (${parseNumber(calculateReservistPoints(parseInt(reservistDays) || 0) * 242 * 12).replace(' שקלים', '')}₪ בשנה)`
                      : 'מינימום 30 ימים לזכאות'}
                  </span>
                  <span className={styles.smallNote}>להחזר מס על שנת 2026 הזינו את ימי המילואים של 2025, לפי אותן מדרגות.</span>
                </motion.div>
              )}
              </AnimatePresence>
            </div>
            
            <button type="submit">
              <span>חשב עכשיו</span>
            </button>
          </div>
        </motion.form>

        <AnimatePresence>
          {isSet && (
            <motion.div
              className={styles.taxInfo}
              ref={resultsRef}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: SMOOTH_EASE }}
            >
              <button
                className={styles.infoButton}
                onClick={() => setPopup(true)}
                aria-label="מידע נוסף"
              >
                <AiOutlineQuestionCircle size={22} />
              </button>

              <div className={styles.differenceSection}>
                <h2>החיסכון שלכם ב-2027 לעומת 2023</h2>
                <div className={styles.differenceCards}>
                  <div className={styles.differenceCard}>
                    <span className={styles.differenceLabel}>חודשי</span>
                    <span className={styles.differenceValue}>
                      <CountUp
                        start={prevCalculation.monthlyDifference}
                        end={calculation.monthlyDifference}
                        suffix=" ₪"
                        duration={1}
                      />
                    </span>
                  </div>
                  <div className={styles.differenceCard}>
                    <span className={styles.differenceLabel}>שנתי</span>
                    <span className={styles.differenceValue}>
                      <CountUp
                        start={prevCalculation.annualDifference}
                        end={calculation.annualDifference}
                        suffix=" ₪"
                        duration={1}
                      />
                    </span>
                  </div>
                </div>
              </div>

              <div className={styles.yearsComparison}>
                <div className={styles.yearCard}>
                  <h3>2023</h3>
                  <div className={styles.yearStats}>
                    <div className={styles.stat}>
                      <span className={styles.statLabel}>מס חודשי</span>
                      <span className={styles.statValue}>
                        <CountUp
                          start={prevCalculation.monthlyTax2023}
                          end={calculation.monthlyTax2023}
                          suffix=" ₪"
                          duration={1}
                        />
                      </span>
                    </div>
                    <div className={styles.stat}>
                      <span className={styles.statLabel}>מס שנתי</span>
                      <span className={styles.statValue}>
                        <CountUp
                          start={prevCalculation.annualTax2023}
                          end={calculation.annualTax2023}
                          suffix=" ₪"
                          duration={1}
                        />
                      </span>
                    </div>
                  </div>
                </div>

                <div className={styles.yearCard}>
                  <h3>2024-2025</h3>
                  <div className={styles.yearStats}>
                    <div className={styles.stat}>
                      <span className={styles.statLabel}>מס חודשי</span>
                      <span className={styles.statValue}>
                        <CountUp
                          start={prevCalculation.monthlyTax2025}
                          end={calculation.monthlyTax2025}
                          suffix=" ₪"
                          duration={1}
                        />
                      </span>
                    </div>
                    <div className={styles.stat}>
                      <span className={styles.statLabel}>מס שנתי</span>
                      <span className={styles.statValue}>
                        <CountUp
                          start={prevCalculation.annualTax2025}
                          end={calculation.annualTax2025}
                          suffix=" ₪"
                          duration={1}
                        />
                      </span>
                    </div>
                  </div>
                </div>

                <div className={`${styles.yearCard} ${styles.yearCardHighlight}`}>
                  <h3>2026-2027</h3>
                  <div className={styles.yearStats}>
                    <div className={styles.stat}>
                      <span className={styles.statLabel}>מס חודשי</span>
                      <span className={styles.statValue}>
                        <CountUp
                          start={prevCalculation.monthlyTax2026}
                          end={calculation.monthlyTax2026}
                          suffix=" ₪"
                          duration={1}
                        />
                      </span>
                    </div>
                    <div className={styles.stat}>
                      <span className={styles.statLabel}>מס שנתי</span>
                      <span className={styles.statValue}>
                        <CountUp
                          start={prevCalculation.annualTax2026}
                          end={calculation.annualTax2026}
                          suffix=" ₪"
                          duration={1}
                        />
                      </span>
                    </div>
                  </div>
                  {calculation.reservistPoints > 0 && (
                    <div className={styles.reservistNote}>
                      נקודות מילואים: {calculation.reservistPoints} נק׳ ({(calculation.reservistPoints * 242 * 12).toLocaleString('he-IL')} ₪)
                    </div>
                  )}
                  <div className={styles.year2026Disclaimer}>
                    מחושב לפי מדרגות המס שבתוקף מ-1.1.2026 (תיקון 288 לפקודת מס הכנסה). המדרגות זהות ב-2026 וב-2027.
                  </div>
                </div>
              </div>
              <p className={styles.resultNote}>
                אומדן של מס הכנסה בלבד, ללא ביטוח לאומי ומס בריאות. אינו ייעוץ מס. <Link href="/terms">לתנאים המלאים</Link>
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <section className={styles.reservistInfoSection} ref={reservistInfoRef} id="reservist-info">
        <div className={styles.sectionContainer}>
          <AnimatedContent>
            <div className={styles.sectionHeader}>
              <h2>נקודות זיכוי למשרתי מילואים לוחמים</h2>
            </div>
          </AnimatedContent>
          
          <div className={styles.infoCards}>
            <AnimatedContent delay={0.1} style={{ flex: 1, display: 'flex' }}>
              <div className={styles.infoCard}>
                <div className={styles.cardHeader}>
                  <span className={styles.newBadge}>בתוקף!</span>
                  <h3>החלטת ממשלה מספר 3004</h3>
                </div>
                <p>
                  חיילי מילואים <strong>לוחמים</strong> שביצעו לפחות 30 ימי שירות בשנה הקודמת, בצו שגרה או צו 8, זכאים לנקודות זיכוי במס. בשנת המס 2027 הזכאות נקבעת לפי השירות בשנת 2026.
                  המקסימום שאפשר לקבל הוא 4 נקודות 
                  בשווי <strong>11,616 ₪</strong> בשנה (<strong>968 ₪</strong> תשלום פחות מס בחודש).
                </p>
              </div>
            </AnimatedContent>

            <AnimatedContent delay={0.2} style={{ flex: 1, display: 'flex' }}>
              <div className={styles.infoCard}>
                <h3>מי זכאי?</h3>
                <ul className={styles.eligibilityList}>
                  <li>
                    <span className={styles.bulletIcon}>•</span>
                    <span>משרתי מילואים <strong>לוחמים</strong> (״מערך מזכה״ בלשון צה״ל, במדרגי פעילות א׳+, א׳ ו-ב׳)</span>
                  </li>
                  <li>
                    <span className={styles.bulletIcon}>•</span>
                    <span>ביצעו <strong>לפחות 30 ימי שירות</strong> בשנת 2026 (עבור שנת המס 2027)</span>
                  </li>
                  <li>
                    <span className={styles.bulletIcon}>•</span>
                    <span>ההטבה חלה על <strong>שכירים ועצמאיים</strong> כאחד</span>
                  </li>
                  <li>
                    <span className={styles.bulletIcon}>•</span>
                    <span>נפצעתם בשירות וסופחתם לר״מ 2? התקופה נחשבת כימי שמ״פ מזכים</span>
                  </li>
                </ul>
              </div>
            </AnimatedContent>
          </div>

          <AnimatedContent delay={0.1}>
            <div className={styles.pointsTableSection}>
              <h3>טבלת נקודות זיכוי (2026-2027)</h3>
              <div className={styles.tableContainer}>
                <table className={styles.pointsTable}>
                  <thead>
                    <tr>
                      <th>ימי מילואים בשנה הקודמת</th>
                      <th>נקודות זיכוי</th>
                      <th>שווי שנתי</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td>30-39 ימים</td><td>0.5</td><td>1,452 ₪</td></tr>
                    <tr><td>40-49 ימים</td><td>0.75</td><td>2,178 ₪</td></tr>
                    <tr><td>50-54 ימים</td><td>1.0</td><td>2,904 ₪</td></tr>
                    <tr><td>55-59 ימים</td><td>1.25</td><td>3,630 ₪</td></tr>
                    <tr><td>60-64 ימים</td><td>1.5</td><td>4,356 ₪</td></tr>
                    <tr><td>65-69 ימים</td><td>1.75</td><td>5,082 ₪</td></tr>
                    <tr><td>70-74 ימים</td><td>2.0</td><td>5,808 ₪</td></tr>
                    <tr><td>75-79 ימים</td><td>2.25</td><td>6,534 ₪</td></tr>
                    <tr><td>80-84 ימים</td><td>2.5</td><td>7,260 ₪</td></tr>
                    <tr><td>85-89 ימים</td><td>2.75</td><td>7,986 ₪</td></tr>
                    <tr><td>90-94 ימים</td><td>3.0</td><td>8,712 ₪</td></tr>
                    <tr><td>95-99 ימים</td><td>3.25</td><td>9,438 ₪</td></tr>
                    <tr><td>100-104 ימים</td><td>3.5</td><td>10,164 ₪</td></tr>
                    <tr><td>105-109 ימים</td><td>3.75</td><td>10,890 ₪</td></tr>
                    <tr className={styles.maxRow}><td>110+ ימים</td><td>4.0 (מקסימום)</td><td>11,616 ₪</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          </AnimatedContent>

          <div className={styles.howToSection}>
            <AnimatedContent delay={0.1} style={{ flex: 1, display: 'flex' }}>
              <div className={styles.howToCard}>
                <h3>איך לממש את הזיכוי?</h3>
                <div className={styles.howToSteps}>
                  <div className={styles.step}>
                    <span className={styles.stepNumber}>1</span>
                    <div>
                      <strong>שכירים</strong>
                      <p>לסמן בטופס 101 (חלק ח׳, סעיף 16) כי מדובר במשרת מילואים לוחם + להגיש למעסיק את אישור נקודות הזיכוי מצה״ל על השירות בשנת 2026</p>
                    </div>
                  </div>
                  <div className={styles.step}>
                    <span className={styles.stepNumber}>2</span>
                    <div>
                      <strong>עובדים ביותר ממקום אחד</strong>
                      <p>נדרש <a href="https://www.gov.il/he/service/tax-coordination-online" target="_blank" rel="noopener noreferrer">תיאום מס במערכת המקוונת</a></p>
                    </div>
                  </div>
                  <div className={styles.step}>
                    <span className={styles.stepNumber}>3</span>
                    <div>
                      <strong>עצמאים</strong>
                      <p>מימוש במסגרת הדוח השנתי למס הכנסה</p>
                    </div>
                  </div>
                  <div className={styles.step}>
                    <span className={styles.stepNumber}>4</span>
                    <div>
                      <strong>מימוש בדיעבד</strong>
                      <p>לא הספקתם לממש? ניתן להגיש בקשה להחזר מס בדיעבד</p>
                    </div>
                  </div>
                </div>
              </div>
            </AnimatedContent>

            <AnimatedContent delay={0.2} style={{ flex: 1, display: 'flex' }}>
              <div className={styles.howToCard}>
                <h3>איך להנפיק אישור?</h3>
                <div className={styles.certificateSteps}>
                  <p>יש להיכנס ל<a href="https://go.idf.il/n0d8d9w4u3" target="_blank" rel="noopener noreferrer">אזור האישי באתר המילואים</a>:</p>
                  <ol>
                    <li>לחפש את קובץ <strong>נקודות הזיכוי</strong> על השירות בשנת 2026. לא מופיע? אפשר לפנות למוקד המילואים, 1111 שלוחה 4</li>
                    <li>להוריד ולהעביר למעסיק</li>
                  </ol>
                  <p className={styles.note}>
                    <strong>שימו לב:</strong> טופס ״שירות מזכה״ הישן <u>אינו רלוונטי</u> עבור נקודות זיכוי במס! יש להשתמש רק בטופס החדש.
                  </p>
                </div>
              </div>
            </AnimatedContent>
          </div>

          <AnimatedContent delay={0.1}>
            <div className={styles.warningBanner}>
              <span className={styles.warningEmoji}>⚠️</span>
              <div>
                <strong>חשוב לוודא שהנתונים מדויקים!</strong>
                <p>מספר ימי השירות שמופיע באישור עשוי להתעדכן. אם יש פער בין האישור לשירות בפועל - <strong>המתינו לעדכון לפני שתגישו למעסיק</strong> מימוש על בסיס נתון שגוי עלול לגרור דרישת החזר או חוב מול רשות המסים.</p>
              </div>
            </div>
          </AnimatedContent>

          <AnimatedContent delay={0.15}>
            <div className={styles.warningBanner}>
              <span className={styles.warningEmoji}>💡</span>
              <div>
                <strong>לא עובדים כרגע אבל מקבלים תגמולי מילואים מביטוח לאומי?</strong>
                <p>אפשר לבצע תיאום מס: סמנו הכנסה ממשכורת, תיק ניכויים <strong>941774770</strong> ביטוח לאומי כמעסיק משני (״אין לי מעסיק ראשי״). <strong>חשוב:</strong> יש להזין סכום שיביא ל-0% מס - רק כך יודעים לטפל!</p>
              </div>
            </div>
          </AnimatedContent>

          <AnimatedContent delay={0.1}>
            <div className={styles.linksSection} id="useful-links">
              <h4>קישורים שימושיים:</h4>
              <div className={styles.linksGrid}>
                <a href="https://go.idf.il/n0d8d9w4u3" target="_blank" rel="noopener noreferrer" className={styles.linkCard}>
                  הנפקת אישור נקודות זיכוי - אזור אישי
                </a>
                <a href="https://www.miluim.idf.il/articles-list/חיילי-מילואים-במערך-מזכה-הטבה-במס-בדרך-אליכם/" target="_blank" rel="noopener noreferrer" className={styles.linkCard}>
                  תנאי זכאות ופרטים נוספים - אתר המילואים
                </a>
                <a href="https://www.gov.il/he/pages/warrior-credit-points" target="_blank" rel="noopener noreferrer" className={styles.linkCard}>
                  מדריך נקודות זיכוי ללוחמים - רשות המסים
                </a>
                <a href="https://www.gov.il/BlobFolder/dynamiccollectorresultitem/employers-info161225-1/he/IncomeTax_employers-info161225-1.pdf" target="_blank" rel="noopener noreferrer" className={styles.linkCard}>
                  טופס לדוגמה וחוזר למעסיקים
                </a>
                <a href="https://www.gov.il/he/service/tax-coordination-online" target="_blank" rel="noopener noreferrer" className={styles.linkCard}>
                  תיאום מס מקוון
                </a>
                <a href="https://www.gov.il/BlobFolder/service/itc101/he/Service_Pages_Income_tax_annual-report-2024_itc101.pdf" target="_blank" rel="noopener noreferrer" className={styles.linkCard}>
                  טופס 101 מעודכן
                </a>
                <a href="https://secapp.taxes.gov.il/srsimulatorNZ/#/simulator" target="_blank" rel="noopener noreferrer" className={styles.linkCard}>
                  סימולטור לחישוב נקודות זיכוי (מצב משפחתי)
                </a>
                <a href="https://secapp.taxes.gov.il/srsimulatorNZ/#/simulatorMasHachnasah" target="_blank" rel="noopener noreferrer" className={styles.linkCard}>
                  סימולטור לחישוב המס לפי נקודות זיכוי
                </a>
              </div>
            </div>
          </AnimatedContent>

          <div className={styles.schemeSection} id="credit-scheme">
            <AnimatedContent>
              <h3>מדרגות נקודות הזיכוי</h3>
            </AnimatedContent>
            
            <AnimatedContent delay={0.1}>
              <div className={styles.schemeImageWrapper}>
                <Image 
                  src="/reservist-credit-scheme.jpg" 
                  alt="מדרגות נקודות זיכוי למשרתי מילואים לוחמים" 
                  width={800}
                  height={600}
                  className={styles.schemeImage}
                />
              </div>
            </AnimatedContent>

            <div className={styles.schemeDetails}>
              <AnimatedContent delay={0.15}>
                <div className={styles.schemeCard}>
                  <h4>שנת 2027 - על בסיס שירות 2026</h4>
                  <p>הזכאות מחושבת לפי מספר ימי שירות המילואים כלוחם שנעשו בשנת 2026 (צו שגרה או צו 8):</p>
                  <ul>
                    <li><strong>30-39 ימים:</strong> ½ נקודת זיכוי</li>
                    <li><strong>40-49 ימים:</strong> ¾ נקודת זיכוי</li>
                    <li><strong>50+ ימים:</strong> נקודת זיכוי אחת + ¼ על כל 5 ימים נוספים</li>
                  </ul>
                  <p>בשנת המס 2026 חלו קריטריונים זהים, לפי ימי השמ״פ שבוצעו בשנת 2025.</p>
                </div>
              </AnimatedContent>

              <AnimatedContent delay={0.2}>
                <div className={styles.schemeCard}>
                  <h4>תחולה החל משנת 2028</h4>
                  <p>החל משנת 2028, תהיה חלוקה ל-2 מדרגות בלבד:</p>
                  <ul>
                    <li><strong>20+ ימים:</strong> ¾ נקודות זיכוי</li>
                    <li><strong>תוספת:</strong> ¼ נקודת זיכוי בעד כל 5 ימים נוספים מעל 20 יום</li>
                  </ul>
                </div>
              </AnimatedContent>

              <AnimatedContent delay={0.25}>
                <div className={styles.schemeNote}>
                  <strong>ההטבה מוגבלת לעד 4 נקודות זיכוי בסך הכל. נקודות הזיכוי אינן נצברות משנה לשנה!</strong>
                </div>
              </AnimatedContent>
            </div>
          </div>

          <div className={styles.taxDataSection} id="tax-data">
            <AnimatedContent>
              <h3>נתוני מס לפי שנים</h3>
              <p className={styles.taxDataIntro}>
                הטבלה הבאה מציגה את מדרגות המס ושווי נקודת זיכוי בהם משתמש המחשבון:
              </p>
            </AnimatedContent>
            
            <div className={styles.taxDataTables}>
              <AnimatedContent delay={0.1}>
                <div className={styles.taxDataCard}>
                  <h4>שווי נקודת זיכוי</h4>
                  <table className={styles.comparisonTable}>
                    <thead>
                      <tr>
                        <th>שנה</th>
                        <th>שווי חודשי</th>
                        <th>שווי שנתי</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>2023</td>
                        <td>235 ₪</td>
                        <td>2,820 ₪</td>
                      </tr>
                      <tr className={styles.highlightRow}>
                        <td>2024-2027</td>
                        <td>242 ₪</td>
                        <td>2,904 ₪</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </AnimatedContent>

              <AnimatedContent delay={0.2}>
                <div className={styles.taxDataCard}>
                  <h4>מדרגות מס (₪ לחודש)</h4>
                  <table className={styles.comparisonTable}>
                    <thead>
                      <tr>
                        <th>מדרגה</th>
                        <th>שיעור</th>
                        <th>2023</th>
                        <th>2024-2025</th>
                        <th>2026-2027</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>ראשונה</td>
                        <td>10%</td>
                        <td>עד 6,790</td>
                        <td>עד 7,010</td>
                        <td>עד 7,010</td>
                      </tr>
                      <tr>
                        <td>שנייה</td>
                        <td>14%</td>
                        <td>עד 9,730</td>
                        <td>עד 10,060</td>
                        <td>עד 10,060</td>
                      </tr>
                      <tr>
                        <td>שלישית</td>
                        <td>20%</td>
                        <td>עד 15,620</td>
                        <td>עד 16,150</td>
                        <td>עד 19,000</td>
                      </tr>
                      <tr>
                        <td>רביעית</td>
                        <td>31%</td>
                        <td>עד 21,710</td>
                        <td>עד 22,440</td>
                        <td>עד 25,100</td>
                      </tr>
                      <tr>
                        <td>חמישית</td>
                        <td>35%</td>
                        <td>עד 45,180</td>
                        <td>עד 46,690</td>
                        <td>עד 46,690</td>
                      </tr>
                      <tr>
                        <td>שישית</td>
                        <td>47%</td>
                        <td>עד 58,190</td>
                        <td>עד 60,130</td>
                        <td>עד 60,130</td>
                      </tr>
                      <tr>
                        <td>שביעית</td>
                        <td>50%</td>
                        <td colSpan={3}>מעל התקרה</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </AnimatedContent>

              <AnimatedContent delay={0.3}>
                <div className={styles.taxDataCard}>
                  <h4>הבדלים עיקריים</h4>
                  <ul className={styles.differencesList}>
                    <li>
                      <strong>2023 ➡️ 2024:</strong> עדכון מדרגות מס ושווי נקודת זיכוי (235 ₪ ➡️ 242 ₪)
                    </li>
                    <li>
                      <strong>2024 = 2025:</strong> אין שינוי במדרגות או בשווי נקודת זיכוי
                    </li>
                    <li>
                      <strong>2025 ➡️ 2026:</strong> ריווח מדרגות המס - מדרגת 20% עד 19,000 ₪ (במקום 16,150 ₪) ומדרגת 31% עד 25,100 ₪ (במקום 22,440 ₪). שווי נקודת זיכוי ללא שינוי
                    </li>
                    <li>
                      <strong>2026:</strong> תוספת נקודות זיכוי למשרתי מילואים לוחמים (החלטת ממשלה 3004)
                    </li>
                    <li>
                      <strong>2026 = 2027:</strong> אין שינוי במדרגות או בשווי נקודת זיכוי, לפי החוק הקיים
                    </li>
                  </ul>
                </div>
              </AnimatedContent>
            </div>
          </div>
        </div>
      </section>

      <Footer />
      <FeedbackButton />
    </div>
    </MotionConfig>
  );
}
