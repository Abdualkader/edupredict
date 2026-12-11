@echo off
REM ==============================================================================
REM EduPredict — Student Grade Prediction System
REM All-in-One Bootstrap & Runner (Windows Batch Script)
REM ==============================================================================

title EduPredict Launcher
echo Starting EduPredict Launcher...

REM Run Python runner script
python run.py %*

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo Launcher encountered an error.
    pause
)
